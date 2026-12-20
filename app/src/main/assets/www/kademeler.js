// Kademeye göre branş ve ders listeleri (MEB öğretmenlik alanları ve haftalık ders çizelgeleri esas alınmıştır)
(function () {
  var ORTAK_LISE = ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe',
    'İngilizce', 'Almanca', 'Fransızca', 'Arapça', 'Din Kültürü ve Ahlak Bilgisi', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik',
    'Bilişim Teknolojileri', 'Rehberlik ve Psikolojik Danışma', 'Özel Eğitim', 'Kütüphanecilik'];
  var MESLEK = ['Adalet', 'Aile ve Tüketici Hizmetleri', 'Bilişim Teknolojileri', 'Biyomedikal Cihaz Teknolojileri', 'Büro Yönetimi',
    'Çocuk Gelişimi ve Eğitimi', 'Denizcilik', 'Elektrik-Elektronik Teknolojisi', 'Endüstriyel Otomasyon', 'Gazetecilik', 'Gıda Teknolojisi',
    'Giyim Üretim Teknolojisi', 'Grafik ve Fotoğraf', 'Güzellik ve Saç Bakım Hizmetleri', 'Halkla İlişkiler', 'Harita-Tapu-Kadastro',
    'Hasta ve Yaşlı Hizmetleri', 'İnşaat Teknolojisi', 'Kimya Teknolojisi', 'Konaklama ve Seyahat Hizmetleri', 'Kuyumculuk Teknolojisi',
    'Makine ve Tasarım Teknolojisi', 'Metal Teknolojisi', 'Mobilya ve İç Mekân Tasarımı', 'Motorlu Araçlar Teknolojisi', 'Muhasebe ve Finansman',
    'Pazarlama ve Perakende', 'Radyo-Televizyon', 'Sağlık Hizmetleri', 'Tarım', 'Tekstil Teknolojisi', 'Tesisat Teknolojisi ve İklimlendirme',
    'Uçak Bakım', 'Yiyecek İçecek Hizmetleri'];
  var IH = ['Arapça', 'Kur’an-ı Kerim', 'Temel Dinî Bilgiler', 'Hadis', 'Tefsir', 'Fıkıh', 'Siyer', 'Akaid', 'Hitabet ve Mesleki Uygulama', 'Osmanlı Türkçesi'];

  var K = {
    'Okul Öncesi': {
      branslar: ['Okul Öncesi', 'Özel Eğitim', 'Rehberlik ve Psikolojik Danışma'],
      dersler: ['Okul Öncesi Eğitim Programı', 'Türkçe Dil Etkinliği', 'Matematik Etkinliği', 'Fen ve Doğa Etkinliği', 'Sanat Etkinliği', 'Müzik Etkinliği', 'Hareket ve Oyun', 'Drama', 'Okuma Yazmaya Hazırlık']
    },
    'İlkokul': {
      branslar: ['Sınıf', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik', 'Özel Eğitim', 'Rehberlik ve Psikolojik Danışma'],
      dersler: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi',
        'İnsan Hakları, Vatandaşlık ve Demokrasi', 'Beden Eğitimi ve Oyun', 'Görsel Sanatlar', 'Müzik', 'Trafik Güvenliği', 'Oyun ve Fiziki Etkinlikler', 'Serbest Etkinlikler']
    },
    'Ortaokul': {
      branslar: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Almanca', 'Arapça', 'Din Kültürü ve Ahlak Bilgisi',
        'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik', 'Teknoloji ve Tasarım', 'Bilişim Teknolojileri', 'Rehberlik ve Psikolojik Danışma', 'Özel Eğitim', 'Sınıf'],
      dersler: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'İngilizce', 'Almanca', 'Arapça',
        'Din Kültürü ve Ahlak Bilgisi', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik', 'Teknoloji ve Tasarım', 'Bilişim Teknolojileri ve Yazılım',
        'Rehberlik ve Kariyer Planlama', 'Okuma Becerileri', 'Yazarlık ve Yazma Becerileri', 'Matematik Uygulamaları', 'Bilim Uygulamaları',
        'Kur’an-ı Kerim', 'Peygamberimizin Hayatı', 'Temel Dinî Bilgiler', 'Masal ve Destanlarımız', 'Halk Kültürü', 'Drama', 'Medya Okuryazarlığı',
        'Zekâ Oyunları', 'Spor ve Fiziki Etkinlikler', 'Çevre Eğitimi ve İklim Değişikliği', 'Hukuk ve Adalet', 'Afet Bilinci', 'Düşünme Eğitimi',
        'Mantık', 'Proje Tasarımı ve Uygulamaları']
    },
    'Lise': {
      branslar: ORTAK_LISE,
      dersler: ['Türk Dili ve Edebiyatı', 'Matematik', 'Temel Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'T.C. İnkılap Tarihi ve Atatürkçülük',
        'Çağdaş Türk ve Dünya Tarihi', 'Coğrafya', 'Felsefe', 'Mantık', 'Psikoloji', 'Sosyoloji', 'İngilizce', 'Almanca', 'Fransızca', 'Arapça',
        'Din Kültürü ve Ahlak Bilgisi', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik', 'Sağlık Bilgisi ve Trafik Kültürü',
        'Bilgisayar Bilimi', 'Rehberlik ve Yönlendirme', 'Seçmeli Matematik', 'Seçmeli Fizik', 'Seçmeli Kimya', 'Seçmeli Biyoloji',
        'Seçmeli Türk Dili ve Edebiyatı', 'Seçmeli Tarih', 'Seçmeli Coğrafya', 'Proje Hazırlama', 'Astronomi ve Uzay Bilimleri', 'Girişimcilik']
    },
    'Meslek Lisesi': {
      branslar: ORTAK_LISE.concat(MESLEK),
      dersler: null
    },
    'İmam Hatip': {
      branslar: ['Din Kültürü ve Ahlak Bilgisi', 'Arapça'].concat(ORTAK_LISE.filter(function (b) { return b !== 'Din Kültürü ve Ahlak Bilgisi' && b !== 'Arapça'; })),
      dersler: null
    },
    'Özel Eğitim': {
      branslar: ['Özel Eğitim', 'Sınıf', 'Okul Öncesi', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik', 'Rehberlik ve Psikolojik Danışma'],
      dersler: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun',
        'Günlük Yaşam Becerileri', 'Toplumsal Yaşam Becerileri', 'İletişim Becerileri', 'Dil ve İletişim', 'Okuma Yazma', 'İş Eğitimi', 'Destek Eğitim Odası']
    },
    'Rehberlik (RAM / PDR)': {
      branslar: ['Rehberlik ve Psikolojik Danışma', 'Özel Eğitim'],
      dersler: ['Rehberlik ve Yönlendirme', 'Rehberlik ve Kariyer Planlama', 'Sınıf Rehberlik Etkinlikleri', 'Bireysel Görüşme', 'Grup Çalışmaları']
    }
  };
  K['Meslek Lisesi'].dersler = K['Lise'].dersler.concat(MESLEK.map(function (m) { return m + ' alan dersleri'; }), ['Mesleki Gelişim Atölyesi', 'İşletmelerde Mesleki Eğitim']);
  K['İmam Hatip'].dersler = IH.concat(K['Lise'].dersler, K['Ortaokul'].dersler.filter(function (d) { return K['Lise'].dersler.indexOf(d) < 0; }));

  window.KADEMELER = K;
  window.KADEME_ADLARI = Object.keys(K);
})();
