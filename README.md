# Öğretmen Evrak

MEB'e (Türkiye Yüzyılı Maarif Modeli) uygun öğretmen evraklarını telefonda hazırlayan Android uygulaması.

## APK indirme

Her gönderimde GitHub Actions APK'yı derler ve **Releases** sayfasına yükler:
`https://github.com/h4k4ntemur-wq/Apk1/releases/latest` adresinden `.apk` dosyasını indirip kur.

## Yapı

- `app/src/main/assets/www/` : uygulamanın arayüzü (HTML/JS). Evrak şablonları `sablonlar.js` içinde.
- `app/src/main/java/...` : WebView kabuğu (PDF yazdırma, Word paylaşma, bildirimler).
- `app/ogretmenevrak.keystore` : yalnızca bu uygulamanın güncellemelerinin üst üste kurulabilmesi için sabit imza anahtarı.
