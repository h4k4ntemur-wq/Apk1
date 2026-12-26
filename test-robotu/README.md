# Öğretmen test robotu

Uygulamanın web sürümünü telefon boyutunda açar, bir öğretmenin yerine geçer ve o öğretmenin yıl boyunca ihtiyaç duyacağı evrakları asistandan tek tek ister. Çıkan belgeyi müdür yardımcısı ya da müfettiş gözüyle kontrol eder. Bir profil bitince raporunu yazıp sıradakine geçer.

## Çalıştırma

```
cd test-robotu
node calistir.js                    # 35 öğretmen + acemi kullanıcı + genel testler, yaklaşık 11 dakika
node calistir.js fen-ortaokul pdr   # yalnız bu profiller
HIZLI=1 node calistir.js            # Word dosyalarının sayfasını saymadan
node calistir.js --kaydet           # sonucu yeni "son durum" olarak kaydeder
node calistir.js --ekle acemi genel   # yalnız bunları çalıştırıp son tam denemenin üstüne yazar (deneme parça parça yapılabilir)
node acemi.js                       # yalnız acemi kullanıcı testi, 20 saniye
node dogruluk.js                    # Word, hesap ve kopyalama testleri, yaklaşık 15 saniye
node telefon.js                     # telefon taklidi testleri, yaklaşık 10 saniye
node plan-tara.js                   # bütün ders ve sınıfların plan metnini tarar, birkaç saniye
```

`dogruluk.js` ve `telefon.js`, `node calistir.js genel` içinde de çalışır.

Playwright gerekir. Sayfa saymak için LibreOffice ve poppler-utils da kurulu olmalı.

## Her testte değişen 20 öğretmen

`node rastgele.js` (yaklaşık 11 dakika; `evrak`, `form`, `liste` ya da `dosya` yazılırsa yalnız o bölüm) sabit 35 profilin yanında 20 yeni öğretmen üretir ve dört testi de onlarla yapar: evrakları tek tek hazırlama, formların mantığı, sınıf listeleri, Öğretmen Dosyası. Öğretmenler her çalıştırmada baştan seçilir.

- Dağılım dengelidir: 5 ortaokul, 4 ilkokul, 3 lise, 2 okul öncesi, 2 meslek lisesi, 2 imam hatip, 1 özel eğitim, 1 rehber öğretmen. Branş, önceki denemelerde en az çıkanlardan seçilir (`rastgele-gecmis.json`). Ay, sınıf sayısı, öğrenci sayısı, ek ders, rehber sınıfı ve görevler karılmış desteden gelir, yani biri bitmeden aynısı tekrar gelmez.
- Yaklaşık dört branş öğretmeninden birine, sınıflarının hiçbirinde okutulmayan bir ders de yazılır.
- `--goster` yalnız öğretmenleri yazar. `--hatali`, son denemede sorun çıkaran öğretmenleri (`rastgele-hatali.json`) aynı bilgilerle yeniden dener; düzeltme böyle doğrulanır. `--ayni`, son 20 öğretmenin hepsini yeniden dener.
- Yayın kapısında çalışmaz, çünkü rastgele bir öğretmen yüzünden sürüm durmamalı.

## İnsan gibi deneyen robot (gezgin)

Öbür testler belirli bir şeyi arar. Bu bölüm bir hatayı önceden bilmeden arar: her ekranı kullanır, gördüğüne "bunda bir gariplik var mı?" diye bakar.

| Dosya | Ne yapar | Tek başına |
| --- | --- | --- |
| `gezgin.js` | 81 formun her listesindeki her seçeneği ve her ders + sınıf çiftini seçer, her seferinde belgeyi önizler | `node gezgin.js [profil-id] [--form=dyk-plan] [--sinir=25]` |
| `davranis.js` | Aynı formu vazgeçen, acele eden, yarıda bırakan, garip karakter yazan, hiçbir şey yazmayan öğretmen gibi kullanır | `node davranis.js [profil-id]` |
| `araclar.js` | Araç sayfalarında her listeyi ve silme dışındaki her düğmeyi dener | `node araclar.js [profil-id]` |
| `yol.js` | Aynı değişikliği önizleyip dönünce, Belgelerim'den açınca, yarıda bırakıp gelince de yapar; sonuç yeni formdakiyle aynı olmalı | `node yol.js [profil-id]` |
| `gun.js` | DYK ve İYEP'te her günü farklı başlangıçlarla dener; tarihler güne, başlangıca, bitişe ve tatile uymalı | `node gun.js` |
| `kisi.js` | Profildeki zümre ve şube listesini kendini yazmayan, kendini de yazan öğretmen gibi doldurur; adı her evrakta bir kez çıkmalı | `node kisi.js` |
| `icerik.js` | Her evrakı bütün toplantı, dönem ve ay seçenekleriyle açar; başlık “yıl sonu” diyorsa içerik ve tarih de yıl sonu olmalı, kulüp değişince çalışmalar da değişmeli | `node icerik.js` |
| `yorum.js` | Görülenleri yorumlayan kurallar | |
| `insan.js` | Üçünün yayın öncesi kısa turu | `node calistir.js gezgin` |
| `bilinen.js` | Yayını durdurmaması gereken bulgular, nedenleriyle | |

Bütün öğretmenlerle tam tur `node gezgin.js` ile yapılır, dört çekirdekte yaklaşık 40 dakika sürer. Sonuç `cikti/gezgin.json` dosyasına da yazılır.

### Kurallar hangi yöntemden geliyor

- **Tutarlılık soruları** (deneyimli test uzmanlarının kullandığı yöntem): liste kendi içinde tutarlı mı, belge seçilenle aynı şeyi mi söylüyor, öbür seçeneklerden biri neden farklı?
- **Aynı işi iki yoldan yapıp karşılaştırma** (metamorfik test, [Genie](https://arxiv.org/abs/2008.03585)): başka seçeneğe bakıp geri dönünce, önizleyip dönünce, acele edip beklemeyince sonuç aynı kalmalı. Doğru cevabı önceden bilmek gerekmez.
- **Yapay zekânın ekranı yorumlaması:** araştırmalarda böyle robotlar hataların yaklaşık yarısını buluyor, bulduklarının da önemli bir bölümü yanlış alarm çıkıyor ([VisionDroid](https://arxiv.org/html/2407.03037v2), [karşılaştırma](https://arxiv.org/pdf/2407.19053)). Bu yüzden yayını durduran kısım kurallarla çalışır; görüntüleri Claude yeni sürümlerde ayrıca inceler (`goz.js`).

### Yeni bir hata bildirilince

Yalnız o ekrana test yazılmaz. Önce "bunu hangi genel kural yakalardı?" sorulur, kural `yorum.js` dosyasına eklenir ve hatalı eski sürümde gerçekten bulduğu görülür.

## Yayından önce

`.github/workflows/apk.yml` her gönderimde iki makinede aynı anda `node calistir.js --sart acemi genel` ve `node calistir.js --sart gezgin` çalıştırır. Bir test kalırsa bir kez daha dener; yine kalırsa APK de web sürümü de yayınlanmaz. Kalan testler GitHub'daki çalışmanın özetinde yazar. Uygulama bilerek değiştiyse testi aynı gönderimde güncelle.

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
- `dogruluk.js`: inen Word önizlemeyle aynı mı, ek ders, sınav ve not ortalaması doğru mu, kopyalanan metin ve takvim kaydı tam mı
- `telefon.js`: APK'nin telefon bağlantısını taklit eder; kaydet, paylaş, yazdır, hatırlatma, geri tuşu ve yedek çağrılarını okur. İşlev listesini `MainActivity.kt` dosyasından alır, orada olmayan ya da yanlış türde bilgi gönderen çağrı hata sayılır
- `word.js`: Word dosyasının içini okur, önizlemeyle satır satır karşılaştırır (profil denemeleri de kullanır)
- `goz.js`: göz turu. Öğretmenin dokunarak ulaşabildiği her ekranı açar, görüntüsünü (açılan listelerin içiyle birlikte) `cikti/goz/<profil>/` altına koyar, beşerli tabakalar yapar ve gözle görülen kusurları yazar: kesik yazı, iki kez çıkan seçenek, ekran dışında kalan sütun, bölünen başlık, boş gelen alan, küçük düğme. Yeni sürümde `node goz.js turkce-ortaokul sinif-2 matematik-lise` çalıştırılıp tabakalara bakılır. Yayını durdurmaz
- `mantik.js`: mantık testi (`node mantik.js`, yaklaşık 15 saniye). Alanlar doğru sırada mı (önce sınıf, sonra öğrenci), bir seçim değişince ona bağlı liste ve öğrenme çıktıları değişiyor mu, bitiş başlangıçtan önce olunca uyarı var mı, seçim sırasında sayfa donuyor mu
- `sinif-liste.js`: bütün form ve ekranlardaki sınıf listelerinde şube (5A) ile sınıf düzeyi (7. sınıf) karışıyor mu (`node sinif-liste.js`, yaklaşık 40 saniye)
- `plan-word.js`: bütün yıllık planların Word dosyasını üretir ve LibreOffice ile gerçekten açar (`node plan-word.js`, yaklaşık 20 saniye).
- `dosya-test.js`: Öğretmen Dosyası'nda evrak tek tek hazırlanıp ekleniyor mu, eklenen işaretli geliyor mu, eski evrak kendiliğinden geliyor mu
- `acemi.js`: yanlış yazan, yarım dolduran, iki kez basan, vazgeçen kullanıcı
- `plan-tara.js`: bütün yıllık planlarda bozuk metin, boş hafta ve aynı kalmış plan arar
- `rapor.js`: raporlar, tekrar süzme, son denemeyle karşılaştırma
- `bilinen.json`: son kaydedilen durum

## Her yıl değişmesi gerekenler

`denetim.js` başındaki tatil ve ders yılı tarihleri, `profiller.js` içindeki senaryo tarihleri.

`node gunluk-tara.js`: her dersin her sınıf düzeyinde 37 haftanın günlük planını okur (yaklaşık 3 dakika). Genel testlere dahil değildir, günlük plan değiştiğinde çalıştırılır.
