// Gezgin robotun gördüğü ama yayını durdurmaması gereken bulgular. Her satırın nedeni yazılıdır; nedeni olmayan satır eklenmez.
// tur 'kabul': hata değil. tur 'bekleyen': gerçek hata, düzeltilince satır silinir. "re" bulgunun yazısında aranır.
module.exports = [
  { tur: 'kabul', kural: 'yanlis-duzey', yer: 'yazili-sinav', re: /Türkçe 3/, neden: 'MEB 3. sınıf Türkçe planının ilk haftaları “Hatırlatma Haftası”; çıktılar bilerek 2. sınıftan' },
  { tur: 'kabul', kural: 'secim-eksik', yer: 'dyk-plan', re: /Seç \(/, neden: 'Kendi dersi DYK listesinde olmayan öğretmende kurs dersi bilerek boş gelir; boşken plan dolmaz' },
  { tur: 'kabul', kural: 'eski-secim', yer: 'deger-yillik', re: /Temizlik/, neden: '“temizlik etkinliği” sıradan bir kelime, değerin adı değil' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'bep-plan', re: /Amaçların dönemi/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, dönem seçimi içerik değiştirmez' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'yillik-plan', re: /Tabloda gösterilecekler/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, kısa ve ayrıntılı plan aynı' },
  { tur: 'kabul', kural: 'yanlis-duzey', yer: 'iyep-plan', re: /çoğu 1, 2\. sınıfın/, neden: 'İYEP 2 ve 3. sınıfta uygulanır; Türkçe çıktıları 1 ve 2. sınıf programındandır (Yönerge 16.11.2026, Geçici md. 1)' },
  { tur: 'kabul', kural: 'satir-tekrar', yer: 'oturma-plani', re: /\.{5}/, neden: 'Öğrenci listesi olmayan sınıfta sıralar elle doldurulsun diye boş çıkar' },
  { tur: 'kabul', kural: 'secim-eksik', yer: 'okul-temelli', re: /8\. sınıf/, neden: 'MEB 8. sınıf çerçeve planlarında okul temelli planlama haftası az (çoğunda bir hafta); plan yalnız o haftaları yazar' },
  { tur: 'kabul', kural: 'secim-eksik', yer: 'oturma-plani', re: /çok kısa/, neden: 'Yalnız listesi kayıtlı sınıfta öğrenci adları yazılır' },
  { tur: 'kabul', kural: 'secim-gecmedi', yer: 'karne-gorusu', re: /eklenmesin/, neden: '“Görüşe eklenmesin” seçeneği bilerek görüşe bir şey yazmaz' },
  { tur: 'kabul', kural: 'icerik-ayni', yer: 'oo-beceri-raporu', neden: 'Her çocuk için öğretmenin dolduracağı boş taslak, dönem yalnız başlığa yazılır' },
  { tur: 'kabul', kural: 'icerik-ayni', yer: 'destek-odasi', neden: 'Öğrenci ve saatleri öğretmen yazar, dönem yalnız başlığa ve tarihe yansır' },
  { tur: 'kabul', kural: 'eski-secim', re: /günleri ve saatleri/, neden: 'İki günlü kursta bir satır değişince öteki satırın günü belgede kalmalı' },
  { tur: 'kabul', kural: 'geri-donmuyor', yer: 'iyep-ders-plan', re: /Ders günleri ve saatleri: Cuma 09:00-09:40, Cumartesi 09:00-09:40/, neden: 'Aynı gün ve saatler; “Cuma, Cumartesi 09:00” yazısı gün başına ayrı saatle yazılıyor' },
];
