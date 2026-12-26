// Gezgin robotun gördüğü ama yayını durdurmaması gereken bulgular. Her satırın nedeni yazılıdır; nedeni olmayan satır eklenmez.
// tur 'kabul': hata değil. tur 'bekleyen': gerçek hata, düzeltilince satır silinir. "re" bulgunun yazısında aranır.
module.exports = [
  { tur: 'kabul', kural: 'yanlis-duzey', yer: 'yazili-sinav', re: /Türkçe 3/, neden: 'MEB 3. sınıf Türkçe planının ilk haftaları “Hatırlatma Haftası”; çıktılar bilerek 2. sınıftan' },
  { tur: 'kabul', kural: 'eski-secim', yer: 'deger-yillik', re: /Temizlik/, neden: '“temizlik etkinliği” sıradan bir kelime, değerin adı değil' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'bep-plan', re: /Amaçların dönemi/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, dönem seçimi içerik değiştirmez' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'yillik-plan', re: /Tabloda gösterilecekler/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, kısa ve ayrıntılı plan aynı' },
  { tur: 'kabul', kural: 'yanlis-duzey', yer: 'iyep-plan', re: /çoğu 1, 2\. sınıfın/, neden: 'İYEP 3 ve 4. sınıfta uygulanır ama kazanımları bilerek 1 ve 2. sınıftandır' },
  { tur: 'kabul', kural: 'satir-tekrar', yer: 'oturma-plani', re: /\.{5}/, neden: 'Öğrenci listesi olmayan sınıfta sıralar elle doldurulsun diye boş çıkar' },
  { tur: 'kabul', kural: 'secim-eksik', yer: 'oturma-plani', re: /çok kısa/, neden: 'Yalnız listesi kayıtlı sınıfta öğrenci adları yazılır' },
  { tur: 'bekleyen', kural: 'yol-eski-kaliyor', neden: 'Kayıtlı belgede bütün alanlar elle yazılmış sayılıyor (app.js, durum.kirli). Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'yol-sessiz-eski', neden: 'Elle ekleme yapılmış alanda ders değişince uyarı ve “Yenile” düğmesi istenecek. Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'kisi-eksik', neden: 'Zümre listesinde kendi adını yazmayan öğretmen evrakta çıkmıyor. Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'kisi-tekrar', yer: 'sok', neden: 'Şube listesine kendini de yazan rehber öğretmen ŞÖK’te iki kez çıkıyor. Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'kisi-profil-eski', yer: 'sok', neden: 'Hatırlanan katılımcı listesi profildeki değişikliği eziyor (sok_katilimcilar). Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'gun-tarih', neden: 'DYK ve İYEP tarihleri gün ve başlangıca tam uymuyor. Geliştirme başlığına iletildi' },
  { tur: 'kabul', kural: 'secim-gecmedi', yer: 'karne-gorusu', re: /eklenmesin/, neden: '“Görüşe eklenmesin” seçeneği bilerek görüşe bir şey yazmaz' },
  { tur: 'kabul', kural: 'icerik-ayni', yer: 'oo-beceri-raporu', neden: 'Her çocuk için öğretmenin dolduracağı boş taslak, dönem yalnız başlığa yazılır' },
  { tur: 'kabul', kural: 'icerik-ayni', yer: 'destek-odasi', neden: 'Öğrenci ve saatleri öğretmen yazar, dönem yalnız başlığa ve tarihe yansır' },
];
