// Profilden bağımsız, "uygulamayı bir gün kullanan öğretmen" denemeleri. Her biri { ad, gecti, ayrinti } döndürür.
const fs = require('fs'), path = require('path');
const profiller = require('./profiller');
module.exports = async function genel(tarayici, R, cikti) {
  const S = [], o = profiller[0];
  const dene = async (ad, f, tarih, prof) => {
    const { p, ctx, hatalar } = await R.ac(tarayici, tarih || o.tarih);
    try { if (prof !== null) await R.profilDoldur(p, prof || o); const a = await f(p, ctx); S.push({ ad, gecti: !a, ayrinti: a || '' }); }
    catch (e) { S.push({ ad, gecti: false, ayrinti: 'Robot takıldı: ' + e.message.split('\n')[0] }); }
    if (hatalar.length) S.push({ ad: ad + ' (hata kaydı)', gecti: false, ayrinti: hatalar.slice(0, 3).join(' | ') });
    await ctx.close();
  };
  const EKRAN = ['#/belgeler', '#/takvim', '#/profil', '#/gunler', '#/asistan', '#/defter', '#/etkinlik', '#/siniflar', '#/program', '#/sinav', '#/ekders', '#/rastgele', '#/cizelge/puan', '#/gorev', '#/gelisim', '#/dosya', '#/grup/kulup', '#/grup/dilekce', '#/bolum/0', '#/bolum/1', '#/bolum/2', '#/bolum/3', '#/bolum/4', '#/form/zumre/yeni', '#/form/yillik-plan/yeni'];
  await dene('Alt sayfaların hepsinde solda geri ve anasayfa tuşu var', async p => { const y = []; for (const e of EKRAN) { await R.git(p, e); if (!await p.locator('#ustEv').count()) y.push(await p.locator('#ust h1').innerText()); } return y.length && 'Menü tuşu kalan sayfalar: ' + y.join(', '); });
  await dene('Dar telefonda (360 px) hiçbir sayfa yana taşmıyor', async p => { await p.setViewportSize({ width: 360, height: 740 }); const y = []; for (const e of ['#/', ...EKRAN]) { await R.git(p, e); await R.bekle(p, 60); const t = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (t > 2) y.push(e + ' (+' + t + ' px)'); } return y.length && y.join(', '); });
  const sinifEkle = async (p, ad, l) => { await R.git(p, '#/siniflar'); await p.fill('#yeniSinif', ad); await p.click('#sinifEkle'); await p.waitForSelector('#sOgr'); await p.fill('#sOgr', l); await p.click('#sKaydet'); await R.bekle(p, 80); };
  const LISTE = '101 Deniz Yılmaz\n102 Ece Kara\n103 Kaan Öz';
  await dene('Profilde yazılan sınıflar Sınıflarım bölümüne geliyor', async p => { await R.git(p, '#/siniflar'); const n = await p.locator('#icerik a.satir').count(); return !n && 'Profilde 8 şube yazılı, Sınıflarım boş. Öğretmen aynı şubeleri ikinci kez giriyor'; });
  await dene('Kaydedilen sınıf listesi evraklara geliyor', async p => { await sinifEkle(p, '7/A', LISTE); const y = []; for (const [id, ad] of [['veli-katilim', 'Veli imza listesi'], ['surec-olcek', 'Süreç ölçeği'], ['kulup-liste', 'Kulüp listesi'], ['bep-plan', 'BEP'], ['veli-gorusme', 'Veli görüşme formu'], ['ogrenci-bilgi', 'Öğrenci bilgi formu']]) { await R.git(p, '#/form/' + id + '/yeni'); const h = await p.locator('#form').evaluate(f => [...f.querySelectorAll('input,textarea,select,option')].map(x => x.value).join(' ')); if (!/Deniz Yılmaz/.test(h)) y.push(ad); } return y.length && '7/A listesi kayıtlı ama şu evraklarda öğrenci adları gelmiyor / seçilemiyor: ' + y.join(', '); });
  await dene('Yedek alıp yeni telefona yükleyince her şey geri geliyor', async (p) => {
    await sinifEkle(p, '7/A', LISTE); await R.git(p, '#/program'); await p.fill('[data-h="0-0"]', '7/A'); await R.git(p, '#/cizelge/puan'); await p.locator('input[data-r]').first().fill('85');
    await R.git(p, '#/profil'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#yedekAl')]); const f = path.join(cikti, 'yedek.json'); await d.saveAs(f);
    const once = await p.evaluate(() => Object.keys(localStorage).sort()); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForSelector('#yedekYukle', { state: 'attached' });
    await p.setInputFiles('#yedekYukle', f); await R.bekle(p, 400); const sonra = await p.evaluate(() => Object.keys(localStorage));
    const AD = { oe_siniflar: 'sınıf ve öğrenci listeleri', oe_program: 'ders programı', oe_cizelge: 'not / kontrol çizelgeleri', oe_sinav: 'sınav analizleri', oe_dosya: 'dosya işaretleri', oe_ekders: 'ek ders bilgileri' };
    const kayip = once.filter(k => !sonra.includes(k)); return kayip.length && 'Yedekte yok, kayboluyor: ' + kayip.map(k => AD[k] || k).join(', '); });
  await dene('Aynı evrakı asistandan iki kez önizleyince Belgelerim’de tek kayıt oluyor', async p => { const i = { soz: 'veli toplantısı tutanağı', s: 'veli-toplanti', cev: { sinif: '7/A', donem: '1. dönem' } }; await R.asistanla(p, i); for (let n = 0; n < 2; n++) { await p.click('#shOnizle'); await R.onizlemeBekle(p); if (!n) { await p.click('#ustSol'); await p.waitForSelector('#shOnizle'); } } await R.git(p, '#/belgeler'); const n = await p.locator('.satir.belge').count(); return n > 1 && n + ' ayrı kayıt oluştu'; });
  await dene('Belgelerim’de aynı türden kayıtlar birbirinden ayrılabiliyor', async p => { for (const s of ['5/A', '7/A']) { await R.git(p, '#/form/veli-toplanti/yeni'); const ss = p.locator('select.serbest-sec[data-hedef="f_sinif"]'); if (await ss.count()) await ss.selectOption('__baska'); await p.fill('#f_sinif', s); await p.click('#kaydetBtn'); } await R.git(p, '#/belgeler'); const l = (await p.locator('.satir.belge .ad').allInnerTexts()).map(x => x.trim()); return new Set(l).size < l.length && '5/A ve 7/A tutanağı aynı adla duruyor: ' + l[0].replace(/\n/g, ' · '); });
  await dene('Önizlemede sayfa yenilenince belge kaybolmuyor', async p => { await R.git(p, '#/form/zumre/yeni'); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await p.reload(); await R.bekle(p, 400); return !await p.locator('#sayfa').count() && 'Anasayfaya atıyor (kayıt Belgelerim’de duruyor)'; });
  // Göz turunda bulunup 1.0.76 ve 1.0.77'de düzelenler
  for (const id of ['turkce-ortaokul', 'matematik-lise', 'sinif-2']) { const q = profiller.find(x => x.id === id); await dene('BEP amaçları ve Kaba Değerlendirme çıktıları dolu geliyor: ' + q.baslik, async p => { const y = [];
    for (const [f, ad] of [['bep-plan', 'BEP'], ['kaba-degerlendirme', 'Kaba Değerlendirme']]) { await R.git(p, '#/form/' + f + '/yeni'); await R.bekle(p, 1200); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const n = ((await R.belgeOku(p)).metin.match(/(T\.[A-ZÇ]\.\d+\.\d+|\b\d+\.\d+\.\d+)\./g) || []).length; if (n < 3) y.push(ad + ' evrakında öğrenme çıktısı yok'); }
    return y.length && y.join(', '); }, q.tarih, q); }
  await dene('Bütün yıllık planlarım: yalnız işaretlenen planlar tek Word’de toplanıyor', async p => { const y = []; await R.git(p, '#/tum-planlar'); await R.bekle(p, 500); const isaretli = await p.$$eval('[data-ders].secili', l => l.map(e => e.dataset.sinif)); if (isaretli.some(s => !['5', '6'].includes(s))) y.push('Açılışta profilde olmayan sınıflar da işaretli: ' + isaretli.join(', '));
    await p.click('#tpTemizle'); if (!await p.locator('#tpWord').isDisabled()) y.push('Hiçbiri seçili değilken düğme açık'); for (const s of ['6', '8']) await p.locator('[data-ders="Görsel Sanatlar"][data-sinif="' + s + '"]').click(); if (!/\b2\b/.test(await p.locator('#tpWord').innerText())) y.push('Düğmede seçilen sayı yanlış');
    await p.click('#tpWord'); await p.waitForSelector('#tWord', { timeout: 15000 }); const m = (await p.locator('.toplu').innerText()).match(/[^\n]*SINIF YILLIK PLANI/g) || []; if (m.length !== 2 || !/6\. SINIF/.test(m[0]) || !/8\. SINIF/.test(m[1])) y.push('Dosyadaki planlar seçilenlerle aynı değil: ' + m.join(', ')); return y.length && y.join('; '); }, null, { ...profiller.find(x => x.id === 'bilisim-ortaokul'), siniflar: '5A, 6A', dersler: ['Görsel Sanatlar'] });
  await dene('Aylık Maarif Raporu iki sınıf düzeyinin de çıktılarını yazıyor', async p => { await R.git(p, '#/form/aylik-rapor/yeni'); await R.bekle(p, 1200); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const m = (await R.belgeOku(p)).metin, e = [5, 6].filter(n => !new RegExp('T\\.[A-ZÇ]\\.' + n + '\\.').test(m)); return e.length && e.join(' ve ') + '. sınıfın çıktıları yok'; }, null, { ...profiller.find(x => x.id === 'turkce-ortaokul'), siniflar: '5A, 6A' });
  await dene('Ders Programım’da beş gün de telefonda görünüyor', async p => { await p.setViewportSize({ width: 360, height: 740 }); await R.git(p, '#/program'); await R.bekle(p, 200); const d = await p.locator('#icerik th').evaluateAll(l => l.filter(e => e.getBoundingClientRect().right > innerWidth).map(e => e.innerText)); return d.length && 'Ekran dışında kalan: ' + d.join(', '); });
  await dene('Önizlemeden Düzenle ve geri tuşuyla dönünce yazılanlar kalıyor', async p => { const y = [], K = 'Matematik', oku = async nasil => { await p.waitForSelector('#f_ders', { timeout: 4000 }).catch(() => {}); if (await p.locator('#f_ders').inputValue().catch(() => '') !== K) y.push(nasil + ' dönünce yazılanlar siliniyor'); };
    await R.git(p, '#/form/dyk-plan/yeni'); await p.selectOption('[data-hedef=f_ders]', K); await R.bekle(p, 800); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await p.click('#duzenleBtn'); await R.bekle(p, 400); await oku('Düzenle ile');
    if (!y.length) { await p.click('#onizleBtn'); await R.onizlemeBekle(p); await p.goBack(); await R.bekle(p, 400); await oku('Geri tuşuyla'); }
    const n = await p.evaluate(() => JSON.parse(localStorage.oe_belgeler || '[]').length); if (n !== 1) y.push('Aynı evrak Belgelerim’e ' + n + ' kez kaydediliyor'); return y.length && y.join('; '); });
  await dene('Formu doldururken geri basınca yazılanlar kaybolmuyor', async p => { await R.git(p, '#/form/veli-gorusme/yeni'); await p.fill('#f_ogrenci', 'Deniz Yılmaz'); await p.fill('#f_konusulanlar', 'Uzun bir görüşme notu'); await p.click('#ustSol'); await R.bekle(p, 80); await R.git(p, '#/form/veli-gorusme/yeni'); return !(await p.inputValue('#f_konusulanlar')) && 'Uyarı vermeden siliniyor'; });
  await dene('Öğretmen Dosyası her sınıf düzeyinin yıllık planını ayrı istiyor', async p => { await R.git(p, '#/form/yillik-plan/yeni'); await p.selectOption('#f_sinif', '5. sınıf'); await p.click('#kaydetBtn'); await R.git(p, '#/dosya'); const s = (await p.locator('.dosya-satir').allInnerTexts()).filter(x => /Yıllık plan/.test(x)); return s.length === 1 && 'Öğretmen 5, 6, 7 ve 8’e giriyor, yalnız 5. sınıf planı var ama dosya planları tamam sayıyor'; });
  await dene('Müfettiş kontrol listesi gerçek durumu gösteriyor', async p => { await R.git(p, '#/form/mufettis/yeni'); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const b = await R.belgeOku(p), n = (b.metin.match(/\| Hazır/g) || []).length; return n > 0 && 'Hiç evrak hazırlanmamışken ' + n + ' satırın hepsinde “Hazır” yazıyor'; });
  await dene('Kulüp planı seçilen kulübe göre değişiyor', async p => { const al = async k => { await R.git(p, '#/form/kulup-plan/yeni'); await p.selectOption('[data-hedef=f_kulup]', k); await p.click('#onizleBtn'); await R.onizlemeBekle(p); return (await R.belgeOku(p)).metin.split(k).join('X'); }; return await al('Satranç Kulübü') === await al('Yeşilay Kulübü') && 'Satranç ve Yeşilay kulübünün planı, kulüp adı dışında kelimesi kelimesine aynı'; });
  const ilk = profiller.find(x => x.id === 'sinif-3');
  await dene('İlkokul öğretmeninden ŞÖK istenmiyor', async p => { const y = []; await R.git(p, '#/dosya'); if (/ŞÖK/.test(await R.metin(p, '#icerik'))) y.push('Öğretmen Dosyası'); await R.git(p, '#/takvim'); if (/Şube öğretmenler kurulu/.test(await R.metin(p, '#icerik'))) y.push('Takvim'); return y.length && y.join(' ve ') + ' ŞÖK gösteriyor; yönergeye göre ilkokul ve okul öncesinde bu kurul yok'; }, ilk.tarih, ilk);
  // Hiçbir alan değiştirilmeden: ilkokulda sınıf öğretmeninin zümresi sınıf düzeyiyle, branş öğretmenininki ders adıyla anılır (Eğitim Kurulları ve Zümreleri Yönergesi md. 12)
  for (const [id, ad, re] of [['sinif-2', 'Sınıf öğretmeninin (2/B) zümre başlığı sınıf düzeyiyle', /(^|\s)2\. SINIF ÖĞRETMENLERİ .*ZÜMRE ÖĞRETMENLER TOPLANTISI TUTANAĞI/], ['ingilizce-ilk-orta', 'İlkokul İngilizce öğretmeninin zümre başlığı ders adıyla', /(^|\s)İNGİLİZCE DERSİ .*ZÜMRE ÖĞRETMENLER TOPLANTISI TUTANAĞI/]]) {
    const z = profiller.find(x => x.id === id);
    await dene(ad, async p => { await R.git(p, '#/form/zumre/yeni'); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const b = (await R.metin(p, '#sayfa')).replace(/\s+/g, ' '), m = b.match(/.{0,120}TOPLANTISI TUTANAĞI/); return !re.test(m ? m[0] : '') && 'Başlık: ' + (m ? m[0] : b.slice(0, 160)); }, z.tarih, z);
  }
  const lise = profiller.find(x => x.id === 'edebiyat-lise');
  await dene('Lise takviminde ŞÖK Kasım ve Nisan’da', async p => { await R.git(p, '#/takvim'); const t = await R.metin(p, '#icerik'); return /ortaokul: Ekim/.test(t) && 'Lise öğretmenine ortaokulun Ekim, Şubat, Haziran ŞÖK tarihleri gösteriliyor, Kasım ve Nisan yok'; }, lise.tarih, lise);
  const iho = profiller.find(x => x.id === 'imam-hatip-ortaokulu');
  await dene('İmam hatip ortaokulunda ŞÖK Ekim, Şubat, Haziran', async p => { await R.git(p, '#/form/sok/yeni'); const s = await p.locator('#f_donem option').allInnerTexts(); return !s.some(x => /Ekim/.test(x)) && 'Seçenekler: ' + s.join(', ') + ' (bunlar lise ayları)'; }, iho.tarih, iho);
  await dene('Mazeret izninde hafta sonu başlangıcı uyarılıyor', async p => { await R.git(p, '#/form/d-mazeret/yeni'); await p.fill('#f_baslangic', '2026-12-19'); await p.click('#onizleBtn'); await R.bekle(p, 400); return !/hafta sonu|cumartesi|okul günü/i.test(await p.locator('body').innerText()) && 'Cumartesi seçilince uyarı çıkmıyor'; });
  await dene('Bilgi girmemiş yeni kullanıcı evrak açabiliyor', async p => { await R.git(p, '#/form/zumre/yeni'); return !await p.locator('#onizleBtn').count() && 'Form açılmadı'; }, null, null);
  // Aylarca kullanılan telefon: öğretmen merak edip başka ders ve sınıfların planını da indirmiş. Listeler yalnız girdiği dersleri göstermeli
  const bil = { ...profiller.find(x => x.id === 'bilisim-ortaokul'), siniflar: '5/A, 6/A', rehber: '', dersler: ['Bilişim Teknolojileri ve Yazılım'] };
  const BASKA = [['Matematik', '7. sınıf'], ['Fen Bilimleri', '8. sınıf'], ['Türkçe', '5. sınıf'], ['Bilişim Teknolojileri ve Yazılım', '8. sınıf']];
  const secenekler = p => p.$$eval('#icerik select', l => l.map(x => [...x.options].map(o => o.textContent.trim()).filter(t => !/^Başka ders seç/.test(t))));
  await dene('Defter Doldur, plan indirilmeden de girilen derslerin metnini veriyor', async p => { await R.git(p, '#/defter'); await R.bekle(p, 400); const l = (await secenekler(p)).flat().join(' | '); return !(/5\. ?s/.test(l) && /6\. ?s/.test(l)) && 'Profilde 5/A ve 6/A yazılı, ama ' + (l ? 'listede yalnız: ' + l : 'öğretmenden önce plan oluşturması isteniyor'); }, bil.tarih, bil);
  await dene('Defter Doldur yalnız girilen dersleri listeliyor', async p => { await p.evaluate(b => { [['Bilişim Teknolojileri ve Yazılım', '5. sınıf'], ['Bilişim Teknolojileri ve Yazılım', '6. sınıf'], ...b].forEach(x => App.belgeEkle('yillik-plan', { ders: x[0], sinif: x[1] })); }, BASKA); await R.git(p, '#/defter'); await R.bekle(p, 600); const f = (await secenekler(p)).flat().filter(x => !(/Bilişim/.test(x) && /[56]\. ?s/.test(x))); return f.length && 'Öğretmen yalnız 5 ve 6. sınıf Bilişim dersine giriyor, listede ayrıca çıkanlar: ' + f.join(' | '); }, bil.tarih, bil);
  await dene('Başka ders planı indirmek öbür sayfaların listelerini değiştirmiyor', async p => {
    const hepsi = async () => { const r = {}; const f = await p.evaluate(() => Sablonlar.liste.map(s => '#/form/' + s.id + '/yeni')); for (const e of [...EKRAN.filter(x => !/defter|belgeler/.test(x)), ...f]) { await R.git(p, e); await R.bekle(p, 30); r[e] = JSON.stringify(await secenekler(p)); } return r; };
    const once = await hepsi(); await p.evaluate(b => b.forEach(x => App.belgeEkle('yillik-plan', { ders: x[0], sinif: x[1] })), BASKA); const sonra = await hepsi();
    // Yoğun bilgisayarda sayfa 30 ms'de çizilmemiş olabilir: farklı görünen sayfaya bir kez daha, bekleyerek bakılır
    const bak = async e => { await R.git(p, e); await R.bekle(p, 700); return JSON.stringify(await secenekler(p)); }, y = [];
    for (const k of Object.keys(once).filter(k => once[k] !== sonra[k])) { const yeni = await bak(k), belge = await p.evaluate(() => localStorage.oe_belgeler); await p.evaluate(() => App.yaz('oe_belgeler', [])); await p.reload(); await R.bekle(p, 400); if (await bak(k) !== yeni) y.push(k); await p.evaluate(b => { localStorage.oe_belgeler = b; }, belge); await p.reload(); await R.bekle(p, 400); }
    return y.length && 'Değişen sayfalar: ' + y.join(', '); }, bil.tarih, bil);
  // Listeyi öğretmen gibi okur: her ad anlaşılır mı, aynı ad iki kez mi, ilk açılan metin boş mu
  const KISA = ['Bilişim', 'Türk Dili', 'Edebiyat', 'Din Kültürü', 'Beden Eğitimi', 'İnkılap Tarihi', 'T.C. İnkılap Tarihi'];
  for (const id of ['sosyal-ortaokul', 'matematik-ortaokul', 'sinif-1', 'edebiyat-lise', 'ihl-meslek']) {
    const o2 = profiller.find(x => x.id === id);
    await dene('Defter Doldur listesi anlaşılır ve dolu: ' + o2.baslik, async p => {
      await R.git(p, '#/defter'); await R.bekle(p, 600);
      const l = (await secenekler(p))[0] || [], y = [], tam = [o2.brans, ...(o2.dersler || []), ...KISA];
      const kopuk = l.filter(x => !tam.includes(x.replace(/^\d+\. ?sınıf · /, '').trim())); if (kopuk.length) y.push('ders adı yarım: ' + kopuk.join(', '));
      const cift = l.filter((x, n) => l.indexOf(x) !== n); if (cift.length) y.push('aynı ad iki kez: ' + cift.join(', '));
      const bos = []; for (let n = 0; n < l.length; n++) { await p.selectOption('#icerik select', { index: n }); await R.bekle(p, 200); if (/planda içerik yok/.test(await R.metin(p, '#icerik'))) bos.push(l[n]); }
      if (bos.length) y.push('metni boş: ' + bos.join(', ')); return y.join('; '); }, bil.tarih, o2);
  }
  // Katalogda yalnız özel okul türüne ait dersler, o okulda olmayan öğretmenin hiçbir ders listesinde (profil, Defter Doldur, formlar) çıkmamalı
  for (const [id, yasak] of [['sinif-4', 'Müzik Okulu|Spor Ortaokulu|AİHL'], ['bilisim-ortaokul', 'Müzik Okulu|Spor Ortaokulu|AİHL'], ['matematik-lise', 'Müzik Okulu|Spor Ortaokulu|AİHL'], ['imam-hatip-ortaokulu', 'Müzik Okulu|Spor Ortaokulu|AİHL'], ['ihl-meslek', 'Müzik Okulu|Spor Ortaokulu']]) {
    const o3 = profiller.find(x => x.id === id);
    await dene('Ders listelerinde başka okul türünün dersi yok: ' + o3.baslik, async p => { const y = [];
      for (const [e, ad] of [['#/profil', 'Profil'], ['#/defter/b', 'Defter Doldur, Başka ders seç'], ['#/form/yillik-plan/yeni', 'Yıllık plan'], ['#/form/gunluk-plan/yeni', 'Günlük plan'], ['#/form/yazili-sinav/yeni', 'Yazılı sınav']]) {
        await R.git(p, e); await R.bekle(p, 300);
        const f = await p.evaluate(re => { const ozel = new RegExp(re), g = {}; DERS_KATALOG.forEach(d => (g[d.ad] = g[d.ad] || []).push(d.g)); return [...new Set([...document.querySelectorAll('#icerik select option, #icerik button, #icerik label')].map(x => x.textContent.trim()))].filter(x => g[x] && g[x].every(t => ozel.test(t))); }, yasak);
        if (f.length) y.push(ad + ': ' + f.length + ' ders (' + f.slice(0, 3).join(', ') + ')'); }
      return y.join('; '); }, bil.tarih, o3);
  }
  // Sayfa yönü: önizleme, Word dosyası, yazdırma ve Öğretmen Dosyası aynı yönü vermeli; seçim öbür evraklara bulaşmamalı
  const wordYonu = async p => { const y = await R.wordIndir(p, cikti, 'yon-' + Math.random().toString(36).slice(2, 7)); const x = require('child_process').execFileSync('unzip', ['-p', y.yol, 'word/document.xml'], { maxBuffer: 1e9 }).toString(); fs.unlinkSync(y.yol); return /orient="landscape"/.test(x) ? 'yatay' : 'dikey'; };
  await dene('Dikey ve yatay yazdırma seçimi önizleme, Word ve yazdırmada aynı', async p => { const y = []; await p.setViewportSize({ width: 360, height: 740 });
    for (const [id, yon] of [['yillik-plan', 'dikey'], ['zumre', 'yatay']]) { await R.git(p, '#/form/' + id + '/yeni'); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await p.click('[data-yon=' + yon + ']'); await R.bekle(p, 200);
      if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 2) y.push(id + ' telefonda yana taşıyor');
      if (await p.evaluate(() => { const s = document.querySelector('#sayfa'), r = s.getBoundingClientRect().right; return [...s.querySelectorAll('td,th')].some(e => e.getBoundingClientRect().right > r + 1); })) y.push(id + ' tablosu sayfa dışına çıkıyor');
      if (await wordYonu(p) !== yon) y.push(id + ' Word dosyası ' + yon + ' değil');
      const css = await p.locator('#sayfaYonu').evaluate(e => e.textContent); if (!css.includes(yon === 'yatay' ? 'landscape' : 'portrait')) y.push(id + ' yazdırma ' + yon + ' değil');
      await p.reload(); await R.bekle(p, 400); if (await p.locator('[data-yon=' + yon + '].secili').count() !== 1) y.push(id + ' seçimi sayfa yenilenince kayboluyor'); }
    return y.join(', '); });
  await dene('Ders programında seçilen sayfa yönü öbür çizelgeleri değiştirmiyor', async p => {
    await sinifEkle(p, '7/A', LISTE); const ac = async e => { await R.git(p, e); await R.bekle(p, 150); await p.locator('#icerik button').filter({ hasText: /PDF/ }).first().click(); await R.onizlemeBekle(p); };
    await ac('#/program'); await p.click('[data-yon=yatay]'); await R.bekle(p, 150); const y = [];
    for (const [e, ad] of [['#/sinav', 'Sınav analizi'], ['#/cizelge/puan', 'Not çizelgesi']]) { await ac(e); if (await p.locator('[data-yon=yatay].secili').count()) y.push(ad); }
    await ac('#/program'); if (!await p.locator('[data-yon=yatay].secili').count()) y.push('Ders programı seçimi unutuyor'); return y.join(', '); });
  // Günlük planlar: tek tek ve birden çok hafta
  await dene('Birden çok haftanın günlük planı eksiksiz iniyor', async p => { await p.setViewportSize({ width: 360, height: 740 }); const y = []; await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700);
    if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 2) y.push('telefonda yana taşıyor');
    await p.click('#gtSimdi'); await R.bekle(p, 150); const n = await p.locator('.hafta-sec input:checked').count(); if (n !== 14) y.push('24 Aralık’a kadar 14 hafta seçilmeliydi, ' + n + ' seçildi');
    const inen = []; p.on('download', d => inen.push(d.suggestedFilename())); await p.click('#gtAyri'); await R.bekle(p, n * 430 + 1500); if (new Set(inen).size !== n) y.push(n + ' hafta seçildi, ' + new Set(inen).size + ' ayrı dosya indi');
    await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 200); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 }); const m = await p.locator('.toplu .sayfa').allInnerTexts(); if (m.length !== n) y.push('tek dosyada ' + m.length + ' plan var');
    return y.join('; '); }, '2026-12-24T10:00:00');
  await dene('Art arda haftaların günlük planlarında aynı öğrenme çıktısı tekrarlanmıyor', async p => { await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700); await p.click('#gtSimdi'); await R.bekle(p, 150); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 });
    const k = (await p.locator('.toplu .sayfa').allInnerTexts()).map(x => (x.match(/T\.[A-ZÇĞİÖŞÜ]\.\d\.\d+/) || [''])[0]).filter(Boolean); let en = 1, a = 1; k.forEach((x, i) => { a = i && x === k[i - 1] ? a + 1 : 1; en = Math.max(en, a); }); return en > 2 && 'Türkçe 5: ' + en + ' hafta üst üste aynı çıktı yazıyor (' + k.join(', ') + ')'; }, '2026-12-24T10:00:00');
  await dene('Günlük planda seçilen öğrenme çıktısı yazıyor (Bilişim)', async p => { await R.git(p, '#/form/gunluk-plan/yeni'); await R.bekle(p, 400); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const m = (await R.belgeOku(p)).metin, y = []; if (!/BTY\.\d/.test(m)) y.push('çıktının kodu ve adı yok, yalnız a) b) c) maddeleri var'); if (/^\s*\/\s*$/m.test(m)) y.push('Konu satırında tek başına “/” kalıyor'); return y.join('; '); }, bil.tarih, bil);
  await dene('Sınıf öğretmeninin günlük plan formu boş dersle açılmıyor', async p => { await R.git(p, '#/form/gunluk-plan/yeni'); await R.bekle(p, 400); const d = await p.locator('#form select').first().evaluate(e => e.selectedOptions[0].textContent); return d === 'Sınıf' && 'Ders olarak “Sınıf” seçili geliyor, plan boş çıkıyor'; }, bil.tarih, ilk);
  // Bir yılın bütün günlük planları: çıktı satırı var mı, altındaki süreç bileşenleri o çıktının mı
  for (const [id, sinif] of [['matematik-lise'], ['kimya-biyoloji'], ['sosyal-ortaokul'], ['ingilizce-lise'], ['fen-ortaokul'], ['bilisim-ortaokul'], ['sinif-2']]) {
    const o4 = profiller.find(x => x.id === id);
    await dene('Günlük planlarda çıktı ile süreç bileşenleri uyumlu: ' + o4.baslik, async p => {
      await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700); await p.$$eval('.hafta-sec input', l => l.forEach(x => x.checked || x.click())); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 30000 });
      // MEB İngilizce 9 metninde ENG.9.8.P1'in bileşenleri iki ayrı a) b) dizisi hâlinde; ikisi de aynı çıktının
      const l = (await p.$$eval('.toplu .sayfa', s => s.map(x => { const r = [...x.querySelectorAll('tr')].find(r => r.cells[0] && r.cells[0].innerText.trim().startsWith('Öğrenme çık')); return r ? r.cells[1].innerText.trim() : ''; }))).filter(x => x && !/^\.{5}/.test(x));
      const kod = /^["“]?(?:[A-ZÇĞİÖŞÜ]{1,6}\.? ?){0,2}(?:[A-Z]?\d+\.)+ ?[A-Z]{0,2}\d*/, y = [];
      const kodsuz = l.filter(x => !kod.test(x)).length, baska = l.filter(x => { const k = x.match(/\b[A-ZÇĞİÖŞÜ]{1,6}\.\d+\.\d+\.[A-Z]?\d+/g) || []; return new Set(k).size > 1; }).length, karisik = l.filter(x => !x.startsWith('ENG.9.8.P1') && (x.match(/^[abcç]\)/gm) || []).some((h, n, a) => a.indexOf(h) !== n)).length;
      if (kodsuz) y.push(l.length + ' planın ' + kodsuz + ' tanesinde çıktının kodu ve adı yok'); if (baska) y.push(baska + ' planda başka çıktının bileşenleri yazıyor'); if (karisik) y.push(karisik + ' planda birden çok çıktının bileşenleri karışık');
      return y.join('; '); }, '2026-12-24T10:00:00', o4);
  }
  await dene('Günlük planın tarihi ders programındaki gün oluyor', async p => { await R.git(p, '#/program'); await p.fill('[data-h="2-0"]', '5/A'); await p.keyboard.press('Tab'); await R.bekle(p, 100); await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 600); await p.click('#gtSimdi'); await R.bekle(p, 100); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 }); const g = (await p.locator('.toplu .sayfa').allInnerTexts()).map(x => (x.match(/(\d\d)\.(\d\d)\.(\d{4})/) || []).slice(1)).filter(x => x.length && new Date(+x[2], x[1] - 1, +x[0]).getDay() !== 3); return g.length && '5/A dersi çarşamba, ' + g.length + ' planın tarihi başka gün'; }, '2026-12-24T10:00:00');
  // Günlük Planları İndir: önce kendi dersleri, "Başka ders seç…" ile kademedeki öbür dersler
  for (const id of ['bilisim-ortaokul', 'matematik-lise', 'sinif-2']) {
    const o5 = profiller.find(x => x.id === id);
    await dene('Günlük planlarda başka ders seçilebiliyor: ' + o5.baslik, async p => {
      const y = [], ad = s => p.$$eval(s + ' option', l => l.map(x => x.textContent)); await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700);
      const kendi = await ad('#gtDers'); if (kendi[kendi.length - 1] !== 'Başka ders seç…') return 'listenin sonunda “Başka ders seç…” yok'; if (kendi.length > 10) y.push('kendi dersleri yerine ' + kendi.length + ' ders listeleniyor');
      await p.selectOption('#gtDers', '_baska'); await R.bekle(p, 500); const sec = q => p.locator(q).evaluate(e => e.selectedOptions[0].textContent), kad = o5.id === 'sinif-2' ? 'İlkokul' : /lise/.test(o5.id) ? 'Lise' : 'Ortaokul';
      if (await sec('#gtKad') !== kad) y.push('kademe ' + kad + ' yerine ' + await sec('#gtKad') + ' seçili geliyor'); if (await p.locator('#gtBaska').inputValue()) y.push('ders kendiliğinden seçiliyor');
      const diger = await ad('#gtBaska'); await p.selectOption('#gtBaska', diger.find(x => x === 'Fen Bilimleri' || x === 'Coğrafya')); await R.bekle(p, 500); const ders = await p.locator('#gtBaska').inputValue(), s = await ad('#gtSinif'), son = s[s.length - 1]; if (!s.every(x => /^\d+\. sınıf$/.test(x))) y.push('sınıf listesinde şube adı var'); await p.selectOption('#gtSinif', son); await R.bekle(p, 400);
      await p.click('#gtSimdi'); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 }); const m = (await p.locator('.toplu .sayfa').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')); if (m.length !== 14 || !m.every(x => x.includes(ders + ' / ' + son))) y.push(ders + ' ' + son + ' planları doğru inmedi');
      return y.join('; '); }, '2026-12-24T10:00:00', o5);
  }
  // Kademe seçince temel dersler her öğretmende aynı olmalı (okul türü yalnız özel okul derslerini eler)
  for (const id of ['ihl-meslek', 'imam-hatip-ortaokulu', 'meslek-lisesi', 'pdr']) {
    const o6 = profiller.find(x => x.id === id);
    await dene('Her kademenin temel dersleri seçilebiliyor: ' + o6.baslik, async p => {
      const y = [], temel = { İlkokul: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce'], Ortaokul: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Müzik'], Lise: ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Tarih', 'Coğrafya'] };
      await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700); if (!await p.locator('#gtKad').count()) { await p.selectOption('#gtDers', '_baska'); await R.bekle(p, 400); }
      for (const k in temel) { await p.selectOption('#gtKad', k); await R.bekle(p, 300); const l = await p.$$eval('#gtBaska option', l => l.map(x => x.textContent)), e = temel[k].filter(x => !l.includes(x)); if (e.length) y.push(k + ' listesinde yok: ' + e.join(', ')); }
      return y.join('; '); }, '2026-12-24T10:00:00', o6);
  }
  await dene('Anaokulu öğretmenine ortaokul planı verilmiyor', async p => { await R.git(p, '#/gunluk-toplu'); await R.bekle(p, 700); if (!await p.locator('#gtTek').count()) return ''; await p.click('#gtSimdi'); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 });
    const m = (await p.locator('.toplu .sayfa').first().innerText()).replace(/\s+/g, ' '), k = m.match(/T\.[A-ZÇĞİÖŞÜ]\.5\.\d+/); return k && '“5 Yaş” sınıfı 5. sınıf sayılıyor; ' + (m.match(/Ders \/ sınıf (.*?) Tarih/) || [])[1] + ' için ortaokul çıktısı yazılıyor (' + k[0] + ')'; }, '2026-12-24T10:00:00', profiller.find(x => x.id === 'okul-oncesi'));
  // DYK sınıf düzeyine göre açılır: listede şube değil, kademenin bütün düzeyleri olmalı ve seçilen düzeyin konuları gelmeli
  for (const [id, siniflar, duzey, ders, kod] of [['turkce-ortaokul', '5A, 6A', [5, 6, 7, 8], 'Türkçe', /T\.(?:[A-ZÇĞİÖŞÜ]\.)?8\.\d/], ['matematik-lise', '9/A, 10/A', [9, 10, 11, 12], 'Matematik', /(?:^|[^\d.])12\.\d\.\d/m]]) {
    const o7 = { ...profiller.find(x => x.id === id), siniflar };
    await dene('DYK planında sınıf düzeyi seçiliyor, şube değil: ' + o7.baslik, async p => {
      await R.git(p, '#/form/dyk-plan/yeni'); await R.bekle(p, 500); const y = [], s = p.locator('#form select').filter({ has: p.locator('option', { hasText: /^\d+\. sınıf$/ }) }).first(); if (!await s.count()) return 'sınıf düzeyi listesi yok';
      const l = (await s.locator('option').allTextContents()).filter(x => /\d/.test(x)), sube = l.filter(x => !/^\d+\. sınıf$/.test(x)), yok = duzey.map(n => n + '. sınıf').filter(x => !l.includes(x));
      if (sube.length) y.push('listede şube de var: ' + sube.join(', ')); if (yok.length) y.push('seçilemeyen düzey: ' + yok.join(', ')); if (yok.includes(duzey[3] + '. sınıf')) return y.join('; ');
      // Başka bir kurs dersi seçilince de liste aynı kalmalı
      const d = p.locator('#form select').filter({ has: p.locator('option', { hasText: new RegExp('^' + ders + '$') }) }).first(), baska = duzey[0] === 5 ? 'Fen Bilimleri' : 'Türk Dili ve Edebiyatı'; await d.selectOption(baska); await R.bekle(p, 500);
      const l2 = (await s.locator('option').allTextContents()).filter(x => /\d/.test(x)); if (l2.join() !== duzey.map(n => n + '. sınıf').join()) y.push(baska + ' seçilince liste: ' + l2.join(', ')); await d.selectOption(ders); await R.bekle(p, 500);
      await s.selectOption(duzey[3] + '. sınıf'); await R.bekle(p, 1200); await p.click('#onizleBtn'); await R.onizlemeBekle(p); if (!kod.test((await R.belgeOku(p)).metin)) y.push(duzey[3] + '. sınıf seçilince ' + ders + ' konuları gelmiyor');
      return y.join('; '); }, '2026-12-26T10:00:00', o7);
  }
  // Tek şubesi olan öğretmende aynı sınıf hem "5A" hem "5. sınıf" diye iki kez çıkmamalı
  await dene('Formların sınıf listesinde aynı sınıf iki kez çıkmıyor', async p => { const y = [];
    for (const f of ['gunluk-plan', 'aylik-rapor', 'bep-plan', 'deney-foyu', 'kaba-degerlendirme', 'okul-temelli', 'surec-olcek', 'zep-plan']) { await R.git(p, '#/form/' + f + '/yeni'); await R.bekle(p, 250);
      const c = await p.$$eval('#form select', l => l.map(x => [...x.options].map(o => o.textContent)).filter(o => o.some(a => /^\d+ ?\/? ?[A-ZÇĞİÖŞÜ]$/.test(a) && o.includes(parseInt(a) + '. sınıf'))).map(o => o.filter(a => /\d/.test(a)).join(', '))); if (c.length) y.push(f + ' (' + c[0] + ')'); }
    return y.length && y.length + ' formda: ' + y.join('; '); }, '2026-12-26T10:00:00', { ...profiller.find(x => x.id === 'turkce-ortaokul'), siniflar: '5A, 6A' });
  // 1.0.106'da düzelenler (Hakan'ın toplu listesi ve envanter tablosu)
  const bt = { ...profiller.find(x => x.id === 'bilisim-ortaokul'), siniflar: '5A, 5B, 6A' };
  for (const [gun, sinav, tar, zum] of [['2027-02-03', '1. dönem 2. yazılı', '2027-02-08', '2027-02-09'], ['2027-02-08', '2. dönem 1. yazılı', '2027-02-08', '2027-02-08']]) await dene('İkinci dönem 8 Şubat’ta başlıyor: ' + gun, async p => {
    const v = await p.evaluate(() => { const s = App.degerlerDoldur('yazili-sinav', {}); return [s.sinav, s.tarih, App.degerlerDoldur('zumre', { donem: '2. dönem başı' }).tarih]; });
    return v.join() !== [sinav, tar, zum].join() && 'beklenen ' + [sinav, tar, zum].join(', ') + '; gelen ' + v.join(', '); }, gun + 'T10:00:00', bt);
  await dene('Sınıflarım’a eklenen sınıf evraklarda çıkıyor, silinince kalkıyor', async p => { await R.ogrenciEkle(p, '1A', '1 Su Ak'); const l = async () => { await R.git(p, '#/form/ev-ziyareti/yeni'); await R.bekle(p, 250); return p.$$eval('#form select option', o => o.map(x => x.textContent)); };
    if (!(await l()).includes('1A')) return '1A Ev Ziyareti listesinde yok'; await R.git(p, '#/siniflar'); await p.locator('#icerik a.satir', { hasText: '1A' }).first().click(); await p.click('#sSil'); await p.click('#sSil'); await R.bekle(p, 200);
    return (await l()).includes('1A') && '1A silindiği hâlde listede duruyor'; }, '2026-12-26T10:00:00', bt);
  await dene('ZEP’te düzey, şube ve öğrenci birbirine bağlı', async p => { await R.ogrenciEkle(p, '5A', '1 Ali Kaya'); await R.ogrenciEkle(p, '5B', '3 Can Ak'); await R.git(p, '#/form/zep-plan/yeni'); await R.bekle(p, 300);
    await p.locator('#form button', { hasText: /^Ortaokul$/ }).first().click(); await R.bekle(p, 300); const s = p.locator('#form select'); await s.nth(1).selectOption({ label: '5B' }); await R.bekle(p, 300); const o = await s.nth(2).locator('option').allInnerTexts();
    return !(o.includes('Can Ak') && !o.includes('Ali Kaya')) && '5B seçilince öğrenciler: ' + o.join(', '); }, '2026-12-26T10:00:00', bt);
  await dene('Yazdırmada belgeden başka yazı basılmıyor', async p => { const y = []; for (const f of ['ev-ziyareti', 'd-mazeret', 'zumre']) { await R.git(p, '#/form/' + f + '/yeni'); await R.bekle(p, 250); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await p.emulateMedia({ media: 'print' });
      const f2 = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.closest('.sayfa') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().height).map(e => e.textContent.slice(0, 30))); await p.emulateMedia({ media: 'screen' }); if (f2.length) y.push(f + ': ' + f2.join(' | ')); } return y.join('; '); }, '2026-12-26T10:00:00', bt);
  await dene('Bozuk yedek kayıtlara dokunmuyor', async p => { const al = () => p.evaluate(() => localStorage.oe_profil + localStorage.oe_belgeler), y = []; for (const v of ['merhaba', '{"profil":"x","belgeler":"y"}', '{"profil":{"a":1},"belgeler":{"b":2}}']) { await R.git(p, '#/profil'); await R.bekle(p, 200); const o = await al(); await p.setInputFiles('#yedekYukle', { name: 'y.json', mimeType: 'application/json', buffer: Buffer.from(v) }); await R.bekle(p, 1000); if (await al() !== o) y.push(v); } return y.length && 'kayıtlar değişti: ' + y.join('; '); }, '2026-12-26T10:00:00', bt);
  await dene('Bütün dilekçeler başlıklar altında, her biri bir kez', async p => { await R.git(p, '#/grup/dilekce'); await R.bekle(p, 200); const h = await p.$$eval('#icerik a', l => l.map(a => a.getAttribute('href'))), n = await p.locator('#icerik details').count(), s = await p.evaluate(() => Sablonlar.liste.filter(x => /^d-/.test(x.id)).length); return (h.length !== s || new Set(h).size !== s || n !== 9) && s + ' dilekçeden ' + h.length + ' tanesi görünüyor, ' + n + ' başlık'; }, '2026-12-26T10:00:00', bt);
  await dene('Ders programı aSc tablosundan okunuyor', async p => { const G = [...[1, 2, 3, 4, 5, 6, 7].map((n, i) => ['' + n, 201 + 134 * i, 119, 20]), ...['8:30 - 9:10', '9:20 - 10:00', '10:10 - 10:50', '11:00 - 11:40', '12:20 - 13:00', '13:10 - 13:50', '14:00 - 14:40'].map((s, i) => [s, 201 + 134 * i, 148, 9]), ['İ BİLTEK', 433, 302, 12], ['6/A İHO', 470, 356, 28], ['BİLTEK', 303, 435, 12], ['5/A SINIFI', 403, 488, 28], ['5/A İHO', 470, 621, 28], ['BİLTEK', 303, 701, 12], ['6/A SINIFI', 403, 753, 28], ...['Pa', 'Sa', 'Ça', 'Pe', 'Cu'].map((g, i) => [g, 75, [222, 356, 489, 621, 753][i], 44])].map(([t, cx, y, h]) => ({ t, x: cx - Math.max(10, t.length * h * .5) / 2, y, h }));
    const r = await p.evaluate(l => App.programOku(l), G), b = '{"1-2":"6A İHO","2-1":"5A","2-2":"5A","3-2":"5A İHO","4-1":"6A","4-2":"6A"}', g = JSON.stringify(r && r.hucre); return g !== b && 'okunan: ' + g; }, '2026-12-26T10:00:00', bt);
  return S;
};
