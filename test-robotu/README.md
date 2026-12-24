# Öğretmen test robotu

Uygulamanın web sürümünü telefon boyutunda açar, bir öğretmenin yerine geçer ve o öğretmenin yıl boyunca ihtiyaç duyacağı evrakları asistandan tek tek ister. Çıkan belgeyi müdür yardımcısı ya da müfettiş gözüyle kontrol eder. Bir profil bitince raporunu yazıp sıradakine geçer.

## Çalıştırma

```
cd test-robotu
node calistir.js                    # 18 profilin hepsi, yaklaşık 5 dakika
node calistir.js fen-ortaokul pdr   # yalnız bu profiller
HIZLI=1 node calistir.js            # Word dosyalarının sayfasını saymadan
node calistir.js --kaydet           # sonucu yeni "son durum" olarak kaydeder
```

Playwright gerekir. Sayfa saymak için LibreOffice ve poppler-utils da kurulu olmalı.

## Çıktılar (`cikti/`, depoya girmez)

- `rapor/00-tamami.md`: son denemeye göre düzelenler ve yeni çıkanlar, ardından bütün profiller
- `rapor/01-turkce-ortaokul.md` ve diğerleri: yapılan testler, uzayan işler, hatalar, çözüm önerileri, eksik içerikler
- `tablo.csv`: her evrak bir satır, Excel'de açılır
- `<profil>/`: indirilen Word dosyaları, PDF'leri, metinleri ve ekran görüntüleri
- `sonuc.json`: bütün ayrıntı 

Yalnız birkaç profil çalıştırılırsa sonuçlar `rapor-kismi/` ve `sonuc-kismi.json` içine yazılır, tam denemenin raporu bozulmaz.

Önceki profilde yazılan sorun tekrar yazılmaz, yalnız kaç tane olduğu söylenir.

## Dosyalar

- `profiller.js`: öğretmenler (branş, okul, sınıflar, kulüp, tarih, özel durumlar). Yeni öğretmen eklemek için buraya bir satır yazmak yeter.
- `ihtiyac.js`: profile bakıp hangi evrakların gerektiğini ve öğretmenin bunu nasıl yazacağını çıkarır
- `robot.js`: ekranda yapılanlar (profil doldurma, asistanla konuşma, Word indirme)
- `denetim.js`: belge kontrolleri (tatil günü, toplantı tarihi, boş yer, kademeye uymayan ifade)
- `genel.js`: branştan bağımsız kullanım testleri (yedek, geri tuşu, dar ekran)
- `rapor.js`: raporlar, tekrar süzme, son denemeyle karşılaştırma
- `bilinen.json`: son kaydedilen durum

## Her yıl değişmesi gerekenler

`denetim.js` başındaki tatil ve ders yılı tarihleri, `profiller.js` içindeki senaryo tarihleri.
