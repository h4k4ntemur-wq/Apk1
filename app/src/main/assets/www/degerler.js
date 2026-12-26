/* Değerler eğitimi evrakları: yıllık plan, aylık rapor, dönem/yıl sonu raporu, yürütme kurulu, veli mektubu, etkinlik planı ve anket */
(function () {
  'use strict';
  var Y = Sablonlar.yardimci, bos = Y.bos, tarih = Y.tarih, bugun = Y.bugun, satirlar = Y.satirlar, U = Y.U;
  var ekle = Sablonlar.ekle;
  var KAT = 'Değerler Eğitimi';
  var AYLAR = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
  function buAy() { var m = new Date().getMonth(); return m >= 8 ? AYLAR[m - 8] : m <= 5 ? AYLAR[m + 4] : 'Eylül'; }
  var sinifV = function (p) { return p.rehberSinif || Y.siniflar(p)[0] || ''; };

  // Türkiye Yüzyılı Maarif Modeli Erdem-Değer-Eylem Çerçevesi'ndeki 20 değer
  // t: kısa tanım, k: kazanımlar, e: sınıf etkinlikleri, v: evde yapılabilecekler, a: öğrenci anketi ifadeleri
  var D = {
    'Adalet': { t: 'Herkese hakkını vermek, kurallara ve hakkaniyete uygun davranmak', k: ['Haklı ile haksızı ayırt eder.', 'Kararlarında tarafsız davranır.'], e: ['Sınıf kurallarının birlikte belirlenmesi', '"Hakkaniyetli paylaşım" oyunu', 'Adaletle ilgili hikâye okuma ve tartışma', 'Haftanın adil davranışlarının panoya asılması'], v: ['Kardeşler arasında görev ve paylaşımları adil biçimde yapmak', 'Aile kararlarında çocuğun da fikrini almak', 'Haksızlık gördüğünde nasıl davranacağını birlikte konuşmak'], a: ['Oyunlarda kurallara uyarım.', 'Arkadaşlarım arasında ayrım yapmam.', 'Haksızlık gördüğümde bunu söylerim.', 'Paylaşırken herkesin hakkını gözetirim.', 'Hata yaptığımda sorumluluğu başkasına atmam.'] },
    'Aile bütünlüğü': { t: 'Aile bireyleriyle sevgi, saygı ve dayanışma içinde olmak', k: ['Ailenin toplumdaki önemini açıklar.', 'Aile içi görev ve sorumluluklarını yerine getirir.'], e: ['"Ailemle bir günüm" resim ve yazı çalışması', 'Aile büyükleriyle röportaj ödevi', 'Aile ağacı etkinliği', 'Aileye teşekkür kartı hazırlama'], v: ['Haftada bir aile sohbeti ya da oyun saati yapmak', 'Büyükleri ziyaret etmek ya da aramak', 'Ev işlerinde çocuğa yaşına uygun görev vermek'], a: ['Evde bana verilen görevleri yaparım.', 'Aile büyüklerimi ziyaret etmekten hoşlanırım.', 'Ailemle vakit geçirmeyi severim.', 'Aile bireylerime yardım ederim.', 'Ailemdeki kurallara uyarım.'] },
    'Çalışkanlık': { t: 'Hedeflerine ulaşmak için azim ve gayretle çalışmak', k: ['Çalışmanın başarıya etkisini açıklar.', 'Görevlerini zamanında ve özenle tamamlar.'], e: ['Kişisel hedef kartı hazırlama', 'Çalışkanlıkla başarıya ulaşmış kişilerin hayatlarını tanıma', '"Haftalık çalışma planım" etkinliği', 'Ödev takip çizelgesi'], v: ['Evde düzenli bir ders çalışma saati belirlemek', 'Küçük başarıları takdir etmek', 'Ekran süresini dengelemek'], a: ['Ödevlerimi zamanında yaparım.', 'Zor bir işi yarım bırakmam.', 'Kendime hedefler koyarım.', 'Başarısız olsam da yeniden denerim.', 'Çalışma saatlerime uyarım.'] },
    'Dostluk': { t: 'Güvene dayalı, karşılıksız ve kalıcı arkadaşlık kurmak', k: ['İyi bir arkadaşın özelliklerini sıralar.', 'Arkadaşlarıyla olumlu ilişkiler kurar.'], e: ['"Gizli dost" etkinliği', 'Dostluk konulu şiir ve hikâye okuma', 'İş birliği gerektiren grup oyunları', 'Arkadaşına güzel söz kartı yazma'], v: ['Çocuğun arkadaşlarını tanımak ve eve davet etmek', 'Arkadaşlık sorunlarını sakin bir dille konuşmak', 'Paylaşmayı birlikte örneklemek'], a: ['Arkadaşlarıma güvenirim.', 'Arkadaşım üzgün olduğunda yanında olurum.', 'Arkadaşlarımın sırlarını saklarım.', 'Küstüğüm arkadaşımla barışmaya çalışırım.', 'Yeni arkadaşlar edinmekten hoşlanırım.'] },
    'Duyarlılık': { t: 'Çevresinde olup bitene, canlılara ve topluma karşı ilgili ve hassas olmak', k: ['Çevresindeki sorunları fark eder.', 'Sorunlara çözüm önerileri geliştirir.'], e: ['Okul ve çevre sorunlarını tespit etme çalışması', 'Hayvanlar için mama ve su kabı projesi', 'Engelliler ve yaşlılarla ilgili farkındalık etkinliği', '"Ben olsaydım" empati kartları'], v: ['Haberlerdeki sorunlar hakkında çocukla konuşmak', 'Sokak hayvanlarına birlikte yardım etmek', 'Komşuların ihtiyaçlarına duyarlı olmak'], a: ['Çevremdeki sorunları fark ederim.', 'Canlılara zarar vermem.', 'Başkalarının duygularını anlamaya çalışırım.', 'Yardıma ihtiyacı olanı görürüm.', 'Ortak alanları korurum.'] },
    'Dürüstlük': { t: 'Doğru sözlü olmak, düşündüğü gibi davranmak', k: ['Dürüst davranışların önemini açıklar.', 'Söz ve davranışlarında doğruluktan ayrılmaz.'], e: ['"Bulunan eşya kutusu" uygulaması', 'Dürüstlük temalı drama çalışması', 'Atasözü ve deyim araştırması', 'Güvene dayalı sınav (gözetmensiz kısa quiz) uygulaması'], v: ['Hata yapıldığında doğruyu söylemeyi takdir etmek', 'Verilen sözleri tutmak', 'Küçük yalanlara da örnek olmamak'], a: ['Hata yaptığımda doğruyu söylerim.', 'Başkasının eşyasını izinsiz almam.', 'Verdiğim sözü tutarım.', 'Sınavlarda kopya çekmem.', 'Bulduğum eşyayı sahibine ulaştırırım.'] },
    'Estetik': { t: 'Güzeli fark etmek, düzen ve uyumu önemsemek', k: ['Çevresindeki güzellikleri fark eder.', 'Yaptığı işlerde düzen ve özeni gözetir.'], e: ['Sınıf ve pano düzenleme çalışması', 'Doğa yürüyüşü ve fotoğraf etkinliği', 'Geleneksel sanatlarımızı (ebru, hat, çini) tanıma', 'En düzenli defter sergisi'], v: ['Odasını birlikte düzenlemek', 'Müze ve sergi ziyaretleri yapmak', 'Doğada vakit geçirmek'], a: ['Defterlerimi düzenli tutarım.', 'Doğadaki güzellikleri fark ederim.', 'Sanat etkinliklerinden hoşlanırım.', 'Giyimime ve görünüşüme özen gösteririm.', 'Sınıfımızın güzel görünmesi için çaba gösteririm.'] },
    'Mahremiyet': { t: 'Kendisinin ve başkalarının özel alanına saygı göstermek', k: ['Özel alan ve kişisel sınır kavramlarını açıklar.', 'Başkalarının özel alanına saygı gösterir.'], e: ['"Kişisel alanım" balon etkinliği', 'Dijital mahremiyet ve güvenli internet çalışması', 'İzin istemenin önemi drama çalışması', 'Kişisel bilgilerimi koruyorum afişi'], v: ['Kapıyı çalıp izin istemeyi evde de uygulamak', 'Çocuğun fotoğraflarını izinsiz paylaşmamak', 'İnternette kişisel bilgilerin korunmasını konuşmak'], a: ['Başkalarının eşyalarını izinsiz karıştırmam.', 'Odaya girmeden önce kapıyı çalarım.', 'Kişisel bilgilerimi internette paylaşmam.', 'Arkadaşlarımın sırlarını başkalarına anlatmam.', 'Beni rahatsız eden bir durumu büyüklerime söylerim.'] },
    'Merhamet': { t: 'Başkalarının acısını hissedip yardım etmek istemek', k: ['Merhametli davranışlara örnekler verir.', 'İhtiyaç sahiplerine karşı şefkatli davranır.'], e: ['Huzurevi ziyareti ya da yaşlılara mektup yazma', 'Hayvan barınağı için malzeme toplama', 'Merhamet konulu hikâye ve tartışma', '"İyilik ağacı" panosu'], v: ['Birlikte bir iyilik yapmak', 'Hasta komşu ya da akrabayı ziyaret etmek', 'Canlılara şefkatle yaklaşmayı örneklemek'], a: ['Üzgün birini gördüğümde ona yardım etmek isterim.', 'Hayvanlara iyi davranırım.', 'Yaşlılara yardım ederim.', 'Arkadaşlarımla alay etmem.', 'Başkalarının acısını hissederim.'] },
    'Mütevazılık': { t: 'Alçak gönüllü olmak, kendini başkalarından üstün görmemek', k: ['Mütevazı davranışları kibirli davranışlardan ayırt eder.', 'Başarılarını övünmeden paylaşır.'], e: ['Mütevazı büyüklerimizin hayat hikâyeleri', '"Teşekkür ederim" ve takdir kartları', 'Başarı ve övünme üzerine sınıf tartışması', 'Takım başarısını kutlama etkinliği'], v: ['Başarıları takdir ederken başkalarının katkısını da hatırlatmak', 'Gösterişten uzak bir yaşamı örneklemek', 'Başkalarını küçümsemeyen bir dil kullanmak'], a: ['Başarılarımla övünmem.', 'Başkalarını küçümsemem.', 'Hatalarımı kabul ederim.', 'Başkalarının başarısını takdir ederim.', 'Yardım istemekten çekinmem.'] },
    'Özgürlük': { t: 'Başkalarının haklarına saygı göstererek kendi seçimlerini yapabilmek', k: ['Özgürlüğün sınırlarını açıklar.', 'Kendi haklarını kullanırken başkalarının haklarına saygı gösterir.'], e: ['Bağımsızlık mücadelemizi anlatan okuma çalışması', '"Hak ve sorumluluk" eşleştirme oyunu', 'Sınıf başkanlığı seçimi ve demokrasi etkinliği', 'Fikrimi özgürce söylüyorum (münazara)'], v: ['Çocuğa yaşına uygun seçim hakkı tanımak', 'Fikirlerini dinlemek', 'Özgürlüğün sorumlulukla birlikte geldiğini konuşmak'], a: ['Fikirlerimi rahatça söylerim.', 'Başkalarının fikirlerine saygı duyarım.', 'Seçim yaparken sonuçlarını düşünürüm.', 'Hakkımı ararken kimseye zarar vermem.', 'Kurallara uymanın özgürlüğü koruduğunu bilirim.'] },
    'Sabır': { t: 'Güçlükler karşısında dayanıklı olmak, aceleci davranmamak', k: ['Sabırlı olmanın faydalarını açıklar.', 'Sırasını bekler, öfkesini kontrol eder.'], e: ['Tohum ekme ve büyümeyi gözlemleme', '"Sıra bekleme" oyunları', 'Öfke kontrolü ve nefes egzersizleri', 'Sabırla yapılan uzun soluklu proje (yapboz, örgü, maket)'], v: ['Sıra beklemeyi evde de uygulamak', 'İstekleri hemen değil uygun zamanda karşılamak', 'Birlikte uzun soluklu bir iş (yapboz, bahçe) yapmak'], a: ['Sıramı beklerim.', 'Sinirlendiğimde sakinleşmeye çalışırım.', 'Zor bir işi sabırla bitiririm.', 'İsteklerimin hemen olmasında ısrar etmem.', 'Arkadaşım konuşurken sözünü kesmem.'] },
    'Sağlıklı yaşam': { t: 'Beden ve ruh sağlığını korumak için doğru alışkanlıklar edinmek', k: ['Sağlıklı beslenme ve hareketin önemini açıklar.', 'Günlük yaşamında sağlıklı alışkanlıklar uygular.'], e: ['Sağlıklı beslenme tabağı hazırlama', 'Teneffüs hareket etkinlikleri', 'Uyku ve ekran süresi takip çizelgesi', 'Su içme alışkanlığı kampanyası'], v: ['Aileyle birlikte yürüyüş ya da spor yapmak', 'Hazır gıda tüketimini azaltmak', 'Düzenli uyku saati belirlemek'], a: ['Kahvaltımı düzenli yaparım.', 'Her gün hareket eder ya da spor yaparım.', 'Yeterince su içerim.', 'Ekran karşısında uzun süre kalmam.', 'Zamanında uyurum.'] },
    'Saygı': { t: 'Kendisine, başkalarına ve çevreye değer vermek', k: ['Saygılı davranışlara örnekler verir.', 'Farklı düşünce ve inançlara saygı gösterir.'], e: ['Sınıf kurallarının birlikte belirlenmesi', '"Sihirli sözcükler" (lütfen, teşekkür ederim, özür dilerim) etkinliği', 'Büyüklere saygı konulu drama', 'Farklılıklarımız zenginliğimizdir panosu'], v: ['Selamlaşma ve nezaket sözcüklerini evde kullanmak', 'Büyüklerle konuşma adabını örneklemek', 'Farklılıklara saygıyı konuşmak'], a: ['Büyüklerime saygılı davranırım.', 'Arkadaşlarımın fikirlerini dinlerim.', 'Konuşurken nazik sözcükler kullanırım.', 'Başkalarının eşyalarına özen gösteririm.', 'Farklı olanlarla alay etmem.'] },
    'Sevgi': { t: 'İnsanlara, canlılara ve doğaya karşı yakınlık ve bağlılık duymak', k: ['Sevgisini uygun yollarla ifade eder.', 'Canlılara ve doğaya karşı sevgi gösterir.'], e: ['Öğretmenime sevgi mektubu (24 Kasım)', '"Sevgi zinciri" sınıf etkinliği', 'Atatürk ve çocuk sevgisi okuma çalışması', 'Canlı bakımı (sınıf bitkisi) sorumluluğu'], v: ['Sevgiyi sözle ve davranışla ifade etmek', 'Birlikte kaliteli zaman geçirmek', 'Bitki ya da evcil hayvan bakımında sorumluluk vermek'], a: ['Sevdiklerime bunu söylerim.', 'Arkadaşlarıma sevgiyle davranırım.', 'Bitki ve hayvanları severim.', 'Öğretmenlerimi severim.', 'Okulumu severim.'] },
    'Sorumluluk': { t: 'Kendisine, ailesine, topluma ve çevreye karşı görevlerini yerine getirmek', k: ['Sorumluluklarını sıralar.', 'Üstlendiği görevleri zamanında yerine getirir.'], e: ['Sınıf içi görev dağılımı (nöbetçi, kütüphaneci, bitki sorumlusu)', 'Sorumluluk takip çizelgesi', '"Benim görevim" afiş çalışması', 'Okul bahçesi temizlik etkinliği'], v: ['Çocuğa evde düzenli bir görev vermek', 'Çantasını ve eşyalarını kendisinin hazırlamasına fırsat vermek', 'Sözünü tuttuğunda takdir etmek'], a: ['Okul eşyalarımı kendim hazırlarım.', 'Bana verilen görevleri yaparım.', 'Ödevlerimi hatırlatılmadan yaparım.', 'Hatalarımın sorumluluğunu üstlenirim.', 'Ortak eşyalara özen gösteririm.'] },
    'Tasarruf': { t: 'Kaynakları ölçülü ve yerinde kullanmak', k: ['Tasarrufun bireye ve ülkeye katkılarını açıklar.', 'Su, enerji ve eşyalarını tutumlu kullanır.'], e: ['Yerli Malı Haftası etkinliği', 'Kumbara yapımı', 'Okulda su ve elektrik tasarrufu kampanyası', 'Atık malzemeden yeni ürün tasarlama'], v: ['Birlikte harçlık bütçesi yapmak', 'Gereksiz yanan ışıkları kapatma alışkanlığı', 'Kullanılmayan eşyaları paylaşmak ya da bağışlamak'], a: ['Musluğu açık bırakmam.', 'Harçlığımın bir kısmını biriktiririm.', 'Eşyalarımı özenle kullanırım.', 'Yemeğimi israf etmem.', 'Gereksiz yanan ışıkları kapatırım.'] },
    'Temizlik': { t: 'Kendi bedenini, eşyalarını ve çevresini temiz tutmak', k: ['Kişisel ve çevre temizliğinin önemini açıklar.', 'Temizlik kurallarına uyar.'], e: ['El yıkama ve kişisel bakım uygulaması', 'Sınıf ve okul bahçesi temizliği', 'Geri dönüşüm kutusu oluşturma', 'Dünya Çevre Günü afiş çalışması'], v: ['Kişisel temizlik rutinlerini birlikte oluşturmak', 'Odasını düzenli tutmasını desteklemek', 'Piknik ve gezilerde çöpleri toplamak'], a: ['Yemekten önce ve sonra ellerimi yıkarım.', 'Çöplerimi çöp kutusuna atarım.', 'Sıramı ve çevremi temiz tutarım.', 'Dişlerimi düzenli fırçalarım.', 'Geri dönüşüme dikkat ederim.'] },
    'Vatanseverlik': { t: 'Vatanını, milletini ve millî değerlerini sevmek, korumak', k: ['Millî bayram ve günlerin anlamını açıklar.', 'Millî ve manevi değerlere sahip çıkar.'], e: ['29 Ekim Cumhuriyet Bayramı hazırlıkları', 'İstiklal Marşı\'nın anlamı üzerine çalışma', 'Kahramanlarımızın hayat hikâyeleri', 'Yaşadığım şehrin tarihi ve kültürel mirası araştırması'], v: ['Millî bayramları ailece kutlamak', 'Tarihî ve kültürel mekânları ziyaret etmek', 'Aile büyüklerinden yakın tarihe dair hatıralar dinlemek'], a: ['İstiklal Marşı\'nı saygıyla okurum.', 'Millî bayramlarımızı coşkuyla kutlarım.', 'Bayrağımıza saygı gösteririm.', 'Ülkeme faydalı olmak isterim.', 'Kültürel mirasımızı korurum.'] },
    'Yardımseverlik': { t: 'Karşılık beklemeden ihtiyaç sahiplerine destek olmak', k: ['Yardımlaşmanın toplumsal önemini açıklar.', 'Çevresindeki ihtiyaç sahiplerine yardım eder.'], e: ['Kitap ya da kırtasiye bağış kampanyası', 'Akran öğretimi (ders arkadaşlığı)', 'Yardımlaşma ve dayanışma konulu hikâyeler', 'Okul çevresinde toplum hizmeti çalışması'], v: ['Kullanılmayan oyuncak ve kıyafetleri birlikte bağışlamak', 'Komşulara yardım etmek', 'Ev işlerinde dayanışmayı örneklemek'], a: ['Arkadaşlarıma derslerinde yardım ederim.', 'İhtiyacı olanlarla eşyalarımı paylaşırım.', 'Yardım ederken karşılık beklemem.', 'Evde aileme yardım ederim.', 'Bağış kampanyalarına katılırım.'] }
  };
  var DEGERLER = Object.keys(D).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
  // Aylara önerilen değerler (belirli gün ve haftalarla uyumlu); öğretmen değiştirebilir
  var AY_DEGER = { 'Eylül': 'Saygı', 'Ekim': 'Vatanseverlik', 'Kasım': 'Sevgi', 'Aralık': 'Tasarruf', 'Ocak': 'Çalışkanlık', 'Şubat': 'Dostluk', 'Mart': 'Merhamet', 'Nisan': 'Sorumluluk', 'Mayıs': 'Aile bütünlüğü', 'Haziran': 'Temizlik' };
  var AY_NOT = { 'Ekim': '29 Ekim Cumhuriyet Bayramı', 'Kasım': '10 Kasım Atatürk\'ü Anma, 24 Kasım Öğretmenler Günü', 'Aralık': 'Tutum, Yatırım ve Türk Malları Haftası', 'Ocak': '1. dönem sonu', 'Mart': '12 Mart İstiklal Marşı\'nın Kabulü, 18 Mart Çanakkale Zaferi, Yaşlılar Haftası', 'Nisan': '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı', 'Mayıs': 'Anneler Günü, 19 Mayıs', 'Haziran': 'Dünya Çevre Günü' };
  function d(ad) { return D[ad] || { t: '', k: [], e: [], v: [], a: [] }; }
  function ayDegeri(ay) { return AY_DEGER[ay] || 'Saygı'; }
  var degerAlan = function (bagliAy) {
    return { k: 'deger', l: 'Değer', tip: 'secim', serbest: true, se: DEGERLER, bagli: bagliAy ? ['ay'] : undefined, v: function (p, v) { return ayDegeri((v && v.ay) || buAy()); } };
  };
  // Başka aya ait etkinlik (ör. Eylül raporunda "29 Ekim hazırlıkları") yapılmış gibi yazılmaz
  var GUN_AY = { 'anneler günü': 'Mayıs', 'babalar günü': 'Haziran', 'öğretmenler günü': 'Kasım', 'yaşlılar haftası': 'Mart', 'yerli malı': 'Aralık' };
  function ayaUygun(l, ay) {
    if (!ay) return l;
    return (l || []).filter(function (e) {
      var t = String(e).toLocaleLowerCase('tr-TR'), aylar = AYLAR.filter(function (a) { return new RegExp('\\d\\s*' + a.toLocaleLowerCase('tr-TR')).test(t); });
      Object.keys(GUN_AY).forEach(function (g) { if (t.indexOf(g) >= 0 && aylar.indexOf(GUN_AY[g]) < 0) aylar.push(GUN_AY[g]); });
      return !aylar.length || aylar.indexOf(ay) >= 0;
    });
  }
  var ayAlan = { k: 'ay', l: 'Ay', tip: 'secim', se: AYLAR, v: buAy };
  var sinifAlan = { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: sinifV };
  function rehberImza(p) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: Y.sinifUnvan(p) }], kolon: 1 }; }
  function satirliste(l) { return (l || []).join('\n'); }

  // 1) Yıllık plan
  ekle({
    id: 'deger-yillik', kat: KAT, ad: 'Değerler Eğitimi Yıllık Planı',
    acik: 'Her ay için bir değer seçilir; kazanımlar ve etkinlikler hazır gelir. Sınıf ya da okul planı olarak kullanılabilir.',
    alanlar: [
      { k: 'kapsam', l: 'Plan türü', tip: 'secim', se: ['Sınıf planı', 'Okul planı'], v: 'Sınıf planı' },
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: sinifV, goster: function (v) { return v.kapsam !== 'Okul planı'; } }
    ].concat(AYLAR.map(function (ay) {
      // goster her zaman açık: asistan 10 ayı tek tek sormaz, önerilen değerlerle doldurur
      return { k: 'd_' + ay, l: ay + ' ayının değeri', tip: 'secim', serbest: true, se: DEGERLER, v: AY_DEGER[ay], goster: function () { return true; } };
    })).concat([
      { k: 'hazirlayan', l: 'Hazırlayanlar (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return bos(p.ogretmen, 'Ad Soyad') + ' - ' + Y.sinifUnvan(p); } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: '2026-09-14' }
    ]),
    olustur: function (v, p) {
      var rows = [['Ay', 'Değer', 'Kazanımlar', 'Yapılacak Etkinlikler', 'İlgili Gün / Hafta']];
      AYLAR.forEach(function (ay) {
        var ad = v['d_' + ay] || AY_DEGER[ay], x = d(ad);
        rows.push([ay, U(ad), satirliste(x.k), x.e.map(function (e) { return '- ' + e; }).join('\n'), AY_NOT[ay] || '']);
      });
      var okul = v.kapsam === 'Okul planı';
      return [
        { t: 'ayar', yatay: true },
        { t: 'baslik', m: Y.ustBaslik(p, (okul ? '' : bos(v.sinif, '') + ' sınıfı ') + 'değerler eğitimi yıllık planı') },
        { t: 'tablo', bas: true, g: [9, 13, 26, 36, 16], s: rows, sz: 16 },
        { t: 'p', m: 'Değerler, Türkiye Yüzyılı Maarif Modeli Erdem-Değer-Eylem Çerçevesi esas alınarak belirlenmiştir. Etkinlikler sınıf düzeyine ve okulun imkânlarına göre uyarlanabilir.' },
        { t: 'imza', k: Y.kisiler(v.hazirlayan), kolon: 3 }, Y.onay(p, v.tarih)
      ];
    }
  });

  // 2) Aylık sınıf raporu
  ekle({
    id: 'deger-aylik', kat: KAT, ad: 'Değerler Eğitimi Aylık Sınıf Raporu',
    acik: 'Ayın değeri ve o ay sınıfta yapılan etkinliklerin raporu. Seçilen değere göre etkinlikler hazır gelir.',
    uyari: function (v) {
      var i = AYLAR.indexOf(v.ay), ay = i < 0 ? 0 : (i + 8) % 12 + 1, son = ay ? new Date(ay >= 9 ? 2026 : 2027, ay, 0) : null;
      return son && new Date() < son ? v.ay + ' ayı henüz bitmedi. Rapor ay sonunda hazırlanır; yapılmayan etkinlikleri listeden çıkar.' : null;
    },
    alanlar: [
      sinifAlan, ayAlan, degerAlan(true),
      { k: 'etkinlikler', l: 'Bu ay yapılan etkinlikler', tip: 'maddeler', baslikEtiketi: 'Etkinlik', bagli: ['deger', 'ay'], v: function (p, v) {
        return ayaUygun(d(v.deger).e, v.ay).slice(0, 3).map(function (e) { return { b: e, m: 'Planlandığı şekilde yapıldı.' }; });
      } },
      { k: 'katilim', l: 'Etkinliklere katılan öğrenci sayısı', tip: 'sayi', v: '' },
      { k: 'gozlem', l: 'Öğrencilerde gözlenen davranışlar', tip: 'metin', bagli: ['deger'], v: function (p, v) {
        return 'Öğrencilerin ' + U(v.deger || '').toLocaleLowerCase('tr-TR') + ' değerine yönelik farkındalıklarının arttığı, etkinliklere istekli katıldıkları gözlenmiştir.';
      } },
      { k: 'aksayan', l: 'Yapılamayan / aksayan çalışmalar', tip: 'metin', v: 'Yoktur.' },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', bagli: ['ay'], v: function (p, v) { return Y.ayRaporTarihi(v.ay || buAy()); } }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Yapılan Etkinlik', 'Açıklama / Sonuç']];
      (v.etkinlikler || []).forEach(function (m, i) { rows.push([String(i + 1), m.b || '', m.m || '']); });
      if (rows.length === 1) rows.push(['1', '', '']);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı ' + U(v.ay || '') + ' ayı değerler eğitimi raporu') },
        { t: 'tablo', solBaslik: true, g: [40, 60], s: [['Sınıf', bos(v.sinif)], ['Ay', bos(v.ay)], ['Ayın değeri', bos(v.deger)], ['Değerin tanımı', d(v.deger).t || '....'], ['Katılan öğrenci sayısı', bos(v.katilim, '....')]] },
        { t: 'bas2', m: 'YAPILAN ETKİNLİKLER' },
        { t: 'tablo', bas: true, g: [8, 46, 46], s: rows },
        { t: 'bas2', m: 'GÖZLENEN DAVRANIŞLAR' }, { t: 'p', m: bos(v.gozlem) },
        { t: 'bas2', m: 'YAPILAMAYAN / AKSAYAN ÇALIŞMALAR' }, { t: 'p', m: bos(v.aksayan) },
        { t: 'bosluk' }, rehberImza(p), Y.onay(p, v.tarih)
      ];
    }
  });

  // 3) Dönem sonu / yıl sonu raporu: kaydedilmiş aylık raporlar varsa onlardan doldurulur
  var DONEM = { '1. dönem sonu': ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak'], 'Yıl sonu': AYLAR };
  function aylikKayitlar(v) {
    if (!window.App || !App.belgeler) return {};
    var o = {};
    App.belgeler().filter(function (b) { return b.sablon === 'deger-aylik' && (!v.sinif || !b.degerler.sinif || b.degerler.sinif === v.sinif); })
      .forEach(function (b) { if (!o[b.degerler.ay]) o[b.degerler.ay] = b.degerler; });
    return o;
  }
  ekle({
    id: 'deger-donem', kat: KAT, ad: 'Değerler Eğitimi Dönem Sonu / Yıl Sonu Raporu',
    acik: 'Dönem ya da yıl boyunca işlenen değerlerin özeti. Kaydettiğin aylık raporlar varsa etkinlikler oradan aktarılır.',
    alanlar: [
      { k: 'tur', l: 'Rapor türü', tip: 'secim', se: ['1. dönem sonu', 'Yıl sonu'], v: function () { var m = new Date().getMonth(); return m >= 8 || m <= 1 ? '1. dönem sonu' : 'Yıl sonu'; } },
      sinifAlan,
      { k: 'aylar', l: 'Aylara göre işlenen değerler ve etkinlikler (başlık: ay ve değer)', tip: 'maddeler', baslikEtiketi: 'Ay - Değer', bagli: ['tur', 'sinif'], v: function (p, v) {
        var kayit = aylikKayitlar(v);
        // Henüz gelmemiş ayın etkinlikleri yapılmış gibi yazılmaz (ör. aralıkta hazırlanan raporda ocak boş kalır)
        var tAy = new Date(Y.bugun() + 'T00:00:00').getMonth(), simdi = AYLAR.indexOf(AYLAR[(tAy + 4) % 12] || '');
        if (simdi < 0) simdi = AYLAR.length - 1;
        return (DONEM[v.tur] || AYLAR).map(function (ay) {
          var k = kayit[ay], deger = k ? k.deger : ayDegeri(ay);
          var et = k && k.etkinlikler && k.etkinlikler.length ? k.etkinlikler.map(function (m) { return m.b; }) : AYLAR.indexOf(ay) > simdi ? [] : d(deger).e.slice(0, 2);
          return { b: ay + ' - ' + deger, m: et.join('\n') };
        });
      } },
      { k: 'guclu', l: 'Başarılı bulunan yönler', tip: 'metin', v: '', ipucu: 'Dönem içinde gözlediklerini yaz.' },
      { k: 'gelisim', l: 'Geliştirilmesi gereken yönler', tip: 'metin', v: '', ipucu: 'Örnek: Veli katılımının artırılması' },
      { k: 'oneri', l: 'Öneriler', tip: 'metin', v: 'Değerler eğitimi etkinliklerinin derslerle ilişkilendirilerek sürdürülmesi önerilir.' },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', bagli: ['tur'], v: function (p, v) { return v.tur === 'Yıl sonu' ? Y.yilSonuTarihi() : Y.donemIciTarih('2027-01-04', '2027-01-22'); } }
    ],
    olustur: function (v, p) {
      var rows = [['Ay - Değer', 'Yapılan Etkinlikler']];
      (v.aylar || []).forEach(function (m) { rows.push([m.b || '', satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı değerler eğitimi ' + (v.tur === 'Yıl sonu' ? 'yıl sonu' : '1. dönem sonu') + ' raporu') },
        { t: 'tablo', bas: true, g: [28, 72], s: rows },
        { t: 'bas2', m: 'BAŞARILI BULUNAN YÖNLER' }, (satirlar(v.guclu).length ? { t: 'liste', m: satirlar(v.guclu) } : { t: 'p', m: bos('') }),
        { t: 'bas2', m: 'GELİŞTİRİLMESİ GEREKEN YÖNLER' }, (satirlar(v.gelisim).length ? { t: 'liste', m: satirlar(v.gelisim) } : { t: 'p', m: bos('') }),
        { t: 'bas2', m: 'ÖNERİLER' }, { t: 'p', m: bos(v.oneri) },
        { t: 'bosluk' }, rehberImza(p), Y.onay(p, v.tarih)
      ];
    }
  });

  // 4) Okul yürütme kurulu: kurul listesi ya da toplantı tutanağı
  ekle({
    id: 'deger-kurul', kat: KAT, ad: 'Değerler Eğitimi Yürütme Kurulu',
    acik: 'Okul değerler eğitimi yürütme kurulu üye listesi ya da kurul toplantı tutanağı.',
    alanlar: [
      { k: 'tur', l: 'Belge türü', tip: 'secim', se: ['Kurul üye listesi', 'Toplantı tutanağı'], v: 'Toplantı tutanağı' },
      { k: 'uyeler', l: 'Kurul üyeleri (her satıra "Ad Soyad - Görev")', tip: 'metin', hatirla: 'deger_kurul', v: function (p) {
        return [bos(p.mudur, 'Ad Soyad') + ' - Okul Müdürü (Başkan)', (p.mudurYrd ? p.mudurYrd + ' - ' : '- ') + 'Müdür Yardımcısı', bos(p.ogretmen, 'Ad Soyad') + ' - Değerler Eğitimi Okul Temsilcisi',
          '- Sınıf Rehber Öğretmeni', '- Rehber Öğretmen / Psikolojik Danışman', '- Okul Aile Birliği Temsilcisi', '- Öğrenci Temsilcisi'].join('\n');
      } },
      { k: 'gunu', l: 'Toplantı tarihi', tip: 'tarih', v: bugun, goster: function (v) { return v.tur === 'Toplantı tutanağı'; } },
      { k: 'saat', l: 'Toplantı saati', tip: 'saat', v: '15:00', goster: function (v) { return v.tur === 'Toplantı tutanağı'; } },
      { k: 'yer', l: 'Toplantı yeri', tip: 'yazi', v: 'Öğretmenler odası', goster: function (v) { return v.tur === 'Toplantı tutanağı'; } },
      { k: 'gundem', l: 'Gündem maddeleri ve görüşmeler', tip: 'maddeler', baslikEtiketi: 'Gündem', goster: function (v) { return v.tur === 'Toplantı tutanağı'; }, v: [
        { b: 'Açılış ve yoklama', m: 'Toplantı okul müdürünün açılış konuşmasıyla başladı, üyelerin tamamının hazır bulunduğu görüldü.' },
        { b: 'Yıllık planın görüşülmesi', m: 'Aylara göre işlenecek değerler ve örnek etkinlikler görüşüldü.' },
        { b: 'Ayın değerinin belirlenmesi', m: 'Ayın değeri belirlenerek sınıf rehber öğretmenlerine duyurulmasına karar verildi.' },
        { b: 'Veli katılımı', m: 'Ayın değerinin velilere mektupla duyurulması önerildi.' },
        { b: 'Dilek ve temenniler', m: 'Etkinliklerin fotoğraflarla belgelenmesi ve okul panosunda sergilenmesi istendi.' }] },
      { k: 'kararlar', l: 'Alınan kararlar', tip: 'metin', goster: function (v) { return v.tur === 'Toplantı tutanağı'; }, v: '1. Değerler eğitimi yıllık planı kabul edildi.\n2. Her ay sınıf rehber öğretmenlerince aylık rapor hazırlanmasına karar verildi.\n3. Ayın değerinin okul panosunda ve velilere duyurulmasına karar verildi.' },
      { k: 'tarih', l: 'Belge tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var uyeler = Y.kisiler(v.uyeler);
      if (v.tur === 'Kurul üye listesi') {
        var rows = [['S.No', 'Adı Soyadı', 'Görevi', 'İmza']];
        uyeler.forEach(function (k, i) { rows.push([String(i + 1), k.ad, k.unvan, '']); });
        return [{ t: 'baslik', m: Y.ustBaslik(p, 'değerler eğitimi okul yürütme kurulu') }, { t: 'tablo', bas: true, g: [8, 34, 38, 20], s: rows }, Y.onay(p, v.tarih)];
      }
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'değerler eğitimi yürütme kurulu toplantı tutanağı') },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [['Toplantı tarihi', tarih(v.gunu)], ['Saati', bos(v.saat)], ['Yeri', bos(v.yer)], ['Toplantı başkanı', bos(p.mudur)]] },
        { t: 'bas2', m: 'GÜNDEM' }, { t: 'liste', m: (v.gundem || []).map(function (m) { return m.b; }) },
        { t: 'bas2', m: 'GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ' }].concat(Y.maddeBloklari(v.gundem)).concat([
        { t: 'bas2', m: 'ALINAN KARARLAR' }, { t: 'p', m: bos(v.kararlar) },
        { t: 'imza', k: uyeler, kolon: 3 }
      ]);
    }
  });

  // 5) Veli mektubu
  ekle({
    id: 'deger-veli', kat: KAT, ad: 'Değerler Eğitimi Veli Mektubu',
    acik: 'Ayın değerini velilere tanıtan, evde yapılabilecekleri öneren mektup.',
    alanlar: [
      sinifAlan, ayAlan, degerAlan(true),
      { k: 'evde', l: 'Evde yapılabilecekler', tip: 'metin', bagli: ['deger'], v: function (p, v) { return d(v.deger).v.join('\n'); } },
      { k: 'adet', l: 'Sayfada kaç mektup olsun', tip: 'secim', se: ['1', '2'], v: '1' },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', bagli: ['ay'], v: function (p, v) { return Y.ayBasiTarihi(v.ay || buAy()); } }
    ],
    olustur: function (v, p) {
      var x = d(v.deger), deger = bos(v.deger);
      var tek = [
        { t: 'p', m: 'Sayın Velimiz,', b: true },
        { t: 'p', m: 'Okulumuzda yürütülen değerler eğitimi çalışmaları kapsamında ' + bos(v.ay, '') + ' ayında "' + deger + '" değerini işliyoruz. ' + (x.t ? deger + '; ' + x.t.charAt(0).toLocaleLowerCase('tr-TR') + x.t.slice(1) + ' demektir.' : ''), ind: true },
        { t: 'p', m: 'Değerler en iyi ailede, örnek davranışlarla öğrenilir. Bu ay çocuğunuzla birlikte aşağıdakileri yapmanızı öneririz:', ind: true },
        { t: 'liste', m: satirlar(v.evde) },
        { t: 'p', m: 'Desteğiniz için teşekkür eder, saygılarımı sunarım.', ind: true },
        { t: 'tablo', cizgisiz: true, g: [50, 50], ortala: true, s: [['', tarih(v.tarih) + '\n' + bos(p.ogretmen, '') + '\n' + bos(v.sinif, '') + ' ' + Y.sinifUnvan(p)]] }
      ];
      var bl = [{ t: 'baslik', m: Y.ustBaslik(p, U(v.ay || '') + ' ayının değeri: ' + deger) }].concat(tek);
      if (v.adet === '2') bl = bl.concat([{ t: 'p', m: '- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', h: 'c' }]).concat(tek);
      return bl;
    }
  });

  // 6) Etkinlik planı ya da öğrenci anketi (ön test / son test)
  ekle({
    id: 'deger-etkinlik', kat: KAT, ad: 'Değerler Eğitimi Etkinlik Planı ve Öğrenci Anketi',
    acik: 'Tek bir değer etkinliğinin planı ya da değere yönelik öğrenci anketi (ön test / son test olarak kullanılabilir).',
    alanlar: [
      { k: 'tur', l: 'Belge türü', tip: 'secim', se: ['Etkinlik planı', 'Öğrenci anketi (ön test / son test)'], v: 'Etkinlik planı' },
      sinifAlan,
      { k: 'deger', l: 'Değer', tip: 'secim', serbest: true, se: DEGERLER, v: function () { return ayDegeri(buAy()); } },
      { k: 'etkinlik', l: 'Etkinliğin adı', tip: 'secim', serbest: true, bagli: ['deger'], se: function (p, v) { return d(v.deger).e; }, v: function (p, v) { return d(v.deger).e[0] || ''; }, goster: function (v) { return v.tur === 'Etkinlik planı'; } },
      { k: 'sure', l: 'Süre', tip: 'yazi', v: '1 ders saati (40 dakika)', goster: function (v) { return v.tur === 'Etkinlik planı'; } },
      { k: 'materyal', l: 'Araç-gereç', tip: 'yazi', v: 'Renkli kartonlar, kalem, yapıştırıcı, akıllı tahta', goster: function (v) { return v.tur === 'Etkinlik planı'; } },
      { k: 'akis', l: 'Etkinliğin akışı', tip: 'metin', bagli: ['deger', 'etkinlik'], goster: function (v) { return v.tur === 'Etkinlik planı'; }, v: function (p, v) {
        return '1. Giriş (5 dk): "' + bos(v.deger, '') + '" değeri ile ilgili kısa bir hikâye ya da soru ile dikkat çekilir.\n2. Değerin anlamı (10 dk): Öğrencilerle değerin tanımı ve günlük hayattan örnekler konuşulur.\n3. Uygulama (20 dk): “' + bos(v.etkinlik, 'Etkinlik').replace(/"/g, '') + '” etkinliği öğrencilerle uygulanır.\n4. Değerlendirme (5 dk): Öğrenciler etkinlikten ne öğrendiklerini paylaşır, ürünler panoda sergilenir.';
      } },
      { k: 'ifadeler', l: 'Anket ifadeleri (her satıra bir ifade)', tip: 'metin', bagli: ['deger'], goster: function (v) { return v.tur !== 'Etkinlik planı'; }, v: function (p, v) { return d(v.deger).a.join('\n'); } },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var x = d(v.deger);
      if (v.tur !== 'Etkinlik planı') {
        var rows = [['S.No', 'İfade', 'Her zaman', 'Bazen', 'Hiçbir zaman']];
        satirlar(v.ifadeler).forEach(function (s, i) { rows.push([String(i + 1), s, '', '', '']); });
        return [
          { t: 'baslik', m: Y.ustBaslik(p, bos(v.deger, '') + ' değeri öğrenci anketi') },
          { t: 'tablo', cizgisiz: true, g: [50, 50], s: [['Adı Soyadı: ............................................', 'Sınıfı / No: ' + bos(v.sinif, '..........') + ' / ........']] },
          { t: 'p', m: 'Aşağıdaki ifadeleri okuyarak sana en uygun seçeneğin altına (X) koy. Doğru ya da yanlış cevap yoktur.', ind: true },
          { t: 'tablo', bas: true, g: [8, 50, 14, 14, 14], s: rows },
          { t: 'p', m: 'Uygulama: ☐ Ön test   ☐ Son test        Tarih: ' + tarih(v.tarih) }
        ];
      }
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.deger, '') + ' değeri etkinlik planı') },
        { t: 'tablo', solBaslik: true, g: [30, 70], s: [['Değer', bos(v.deger)], ['Etkinlik', bos(v.etkinlik)], ['Sınıf', bos(v.sinif)], ['Süre', bos(v.sure)], ['Araç-gereç', bos(v.materyal)], ['Kazanımlar', satirliste(x.k) || '....']] },
        { t: 'bas2', m: 'ETKİNLİĞİN AKIŞI' }, { t: 'p', m: bos(v.akis) },
        { t: 'bosluk' }, rehberImza(p), Y.onay(p, v.tarih)
      ];
    }
  });
})();
