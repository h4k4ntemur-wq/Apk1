// Gezgin robotun gördüğü ama yayını durdurmaması gereken bulgular. Her satırın nedeni yazılıdır; nedeni olmayan satır eklenmez.
// tur 'kabul': hata değil. tur 'bekleyen': gerçek hata, düzeltilince satır silinir. "re" bulgunun yazısında aranır.
module.exports = [
  { tur: 'kabul', kural: 'yanlis-duzey', yer: 'yazili-sinav', re: /Türkçe 3/, neden: 'MEB 3. sınıf Türkçe planının ilk haftaları “Hatırlatma Haftası”; çıktılar bilerek 2. sınıftan' },
  { tur: 'kabul', kural: 'eski-secim', yer: 'deger-yillik', re: /Temizlik/, neden: '“temizlik etkinliği” sıradan bir kelime, değerin adı değil' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'bep-plan', re: /Amaçların dönemi/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, dönem seçimi içerik değiştirmez' },
  { tur: 'kabul', kural: 'secim-etkisiz', yer: 'yillik-plan', re: /Tabloda gösterilecekler/, neden: 'Okul öncesi öğretmeninde MEB yıllık planı yok, kısa ve ayrıntılı plan aynı' },
  { tur: 'bekleyen', kural: 'secili-bos', yer: 'karne-gorusu', re: /Geliştirilecek/, neden: 'İlk seçenek boş yazı; “Yazma” gibi bir ad verilmeli. Geliştirme başlığına iletildi' },
  { tur: 'bekleyen', kural: 'duzenle-kayip', yer: 'birlesik-gunluk', re: /1\. grup/, neden: 'Önizleyip Düzenle ile dönünce 1. grubun sınıfı ilk hâline dönüyor. Geliştirme başlığına iletildi' },
];
