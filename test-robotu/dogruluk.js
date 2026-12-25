// Sonucun doğruluğu: inen Word önizlemeyle aynı mı, hesaplar doğru mu, kopyalanan ve kaydedilen bilgi tam mı?
// Beklenen sayılar elle hesaplanmıştır; uygulamanın formülü buraya kopyalanmaz.
const fs = require('fs'), path = require('path'), W = require('./word'), profiller = require('./profiller');
const LISTE = '101 Deniz Yılmaz\n102 Ece Kara\n103 Kaan Öz';

module.exports = async function dogruluk(tarayici, R, cikti) {
  const o = profiller[0], klasor = path.join(cikti, '_dogruluk'); fs.rmSync(klasor, { recursive: true, force: true }); fs.mkdirSync(klasor, { recursive: true });
  const T = [], dene = (ad, f, tarih, prof) => T.push({ ad, f, tarih, prof });
  const sinifEkle = async p => { await R.git(p, '#/siniflar'); await p.fill('#yeniSinif', '7/A'); await p.click('#sinifEkle'); await p.waitForSelector('#sOgr'); await p.fill('#sOgr', LISTE); await p.click('#sKaydet'); await R.bekle(p, 80); };
  // Belge açıkken Word'ü indirir ve önizlemeyle karşılaştırır
  const wordFark = async (p, ad) => { const w = await R.wordIndir(p, klasor, ad.replace(/[^\p{L}\p{N}-]+/gu, '_')); return W.karsilastir(await W.onizlemeOku(p), W.wordOku(w.yol)); };
  const esit = (y, ad, gelen, beklenen) => { if (gelen !== beklenen) y.push(ad + ' ' + beklenen + ' olmalıydı, ' + (gelen || 'boş') + ' çıktı'); };

  // Bütün evraklar dört parçada, boş formla
  for (let n = 0; n < 4; n++) dene('İnen Word önizlemeyle aynı: bütün evraklar (' + (n + 1) + '/4)', async p => {
    const y = [], idler = (await p.evaluate(() => Sablonlar.liste.map(s => [s.id, s.ad]))).filter((_, i) => i % 4 === n);
    for (const [id, ad] of idler) {
      await R.git(p, '#/form/' + id + '/yeni'); await p.waitForSelector('#onizleBtn'); await p.click('#onizleBtn'); await R.onizlemeBekle(p);
      const f = await wordFark(p, id); if (f) y.push(ad + ': ' + f);
    }
    return y.length && y.length + ' evrakta fark var. ' + y.slice(0, 4).join(' / ');
  });
  dene('İnen Word önizlemeyle aynı: birden çok haftanın günlük planı', async p => {
    await R.git(p, '#/gunluk-toplu'); await p.waitForSelector('.hafta-sec input'); await R.bekle(p, 400);
    await p.$$eval('.hafta-sec input', l => l.forEach((x, i) => { if (x.checked !== i < 3) x.click(); }));
    await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 });
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#tWord')]), yol = path.join(klasor, '_toplu.docx'); await d.saveAs(yol);
    const s = await p.locator('.toplu .sayfa').count(); return s !== 3 ? '3 hafta seçildi, ' + s + ' plan geldi' : W.karsilastir(await W.onizlemeOku(p, '.toplu .sayfa'), W.wordOku(yol));
  });
  // 10 saat × 4 hafta × 100 TL + 8 saat × 200 TL = 5.600 TL. Kesinti %15 + %0,759 = 882,50 TL, net 4.717,50 TL
  dene('Ek ders hesabı doğru', async p => {
    const y = [], al = () => Promise.all(['#brut', '#net'].map(s => p.innerText(s)));
    await R.git(p, '#/ekders'); for (const [k, v] of Object.entries({ haftalik: '10', hafta: '4', dyk: '8', ucret: '100', dykUcret: '200', vergi: '15' })) await p.fill('#e_' + k, v);
    let [b, n] = await al(); esit(y, 'Brüt', b, '5.600,00 TL'); esit(y, 'Net', n, '4.717,50 TL');
    await p.reload(); await p.waitForSelector('#brut'); [b] = await al(); esit(y, 'Sayfa yenilenince brüt', b, '5.600,00 TL');
    await p.fill('#e_dyk', ''); [b] = await al(); esit(y, 'Kurs saati boşken brüt', b, '4.000,00 TL'); // yalnız 10 × 4 × 100
    return y.join('; ');
  });
  // 5 soru 10'ar puan. Deniz 50/50 = %100, Ece 0+5+10+5+0 = 20/50 = %40, Kaan sınava girmedi. Ortalama %70
  dene('Sınav analizindeki puan, yüzde ve ortalama doğru', async p => {
    const y = []; await sinifEkle(p); await R.git(p, '#/sinav'); await p.waitForSelector('#ortYuz');
    for (const [r, l] of [[10, 10, 10, 10, 10], [0, 5, 10, 5, 0]].entries()) for (const [c, v] of l.entries()) await p.fill('[data-r="' + r + '"][data-c="' + c + '"]', String(v));
    const oku = s => p.locator(s).allInnerTexts().then(l => l.join(' '));
    esit(y, 'Öğrenci toplamları', (await oku('[data-top]')).trim(), '50 20'); esit(y, 'Soru yüzdeleri', await oku('[data-yuz]'), '50 75 100 75 50'); esit(y, 'Sınıf ortalaması', await oku('#ortYuz'), '70.0');
    await p.fill('[data-r="0"][data-c="0"]', '8'); // 1. soru (8+0)/20 = %40, tekrar edilmeli
    await p.click('#snRapor'); await R.onizlemeBekle(p); const b = (await R.belgeOku(p)).metin;
    if (!/ortalaması: %68\.0/.test(b)) y.push('Raporda sınıf ortalaması %68.0 olmalıydı: ' + ((/ortalaması: \S+/.exec(b) || [])[0] || 'yok')); // (%96 + %40) / 2
    if (!/altında kalan sorular: 1\. soru\./.test(b)) y.push('Raporda %50 altında kalan tek soru 1. soru olmalıydı');
    const f = await wordFark(p, 'sinav-analizi'); if (f) y.push(f); return y.join('; ');
  });
  // (80 + 90 + 100) / 3 = 90, (70 + 85) / 2 = 77,5; boş not ortalamaya girmez
  dene('Not çizelgesinde ortalama doğru, boş not sayılmıyor', async p => {
    const y = []; await sinifEkle(p); await R.git(p, '#/cizelge/puan'); await p.waitForSelector('[data-oz]');
    for (const [r, c, v] of [[0, 0, 80], [0, 1, 90], [0, 2, 100], [1, 0, 70], [1, 2, 85]]) await p.fill('input[data-r="' + r + '"][data-c="' + c + '"]', String(v));
    esit(y, 'Ortalamalar', (await p.locator('[data-oz]').allInnerTexts()).join(' ').trim(), '90.0 77.5');
    await p.click('#cRapor'); await R.onizlemeBekle(p); const b = (await R.belgeOku(p)).metin; if (!/Ece Kara \| 70 \|\s*\| 85 \| 77\.5/.test(b)) y.push('Çıktıda Ece Kara’nın satırı yanlış');
    const f = await wordFark(p, 'not-cizelgesi'); if (f) y.push(f); return y.join('; ');
  });
  dene('Defter Doldur’da kopyalanan metin ekrandakiyle aynı', async p => {
    const y = []; await p.evaluate(() => document.addEventListener('copy', () => { const e = document.activeElement; window.__kopya = 'selectionStart' in e ? e.value.slice(e.selectionStart, e.selectionEnd) : String(getSelection()); }, true));
    await R.git(p, '#/defter'); await p.waitForSelector('#kopyala');
    for (let n = 0; n < 4; n++) {
      const ekran = await p.locator('#defterMetin').textContent(); await p.evaluate(() => { window.__kopya = null; }); await p.click('#kopyala');
      const k = await p.evaluate(() => window.__kopya); if (!ekran.trim()) y.push('defter metni boş'); else if (k !== ekran) y.push(k === null ? 'hiçbir şey kopyalanmadı' : 'ekranda ' + ekran.length + ' harf var, ' + k.length + ' harf kopyalandı');
      await p.click('#onceki'); await R.bekle(p, 250);
    }
    return [...new Set(y)].join('; ');
  });
  dene('Takvime eklenen tarih kalıyor, silinen geri gelmiyor', async p => {
    const y = [], var_ = async () => { await R.git(p, '#/takvim'); return (await R.metin(p, '#icerik')).includes('Robot veli günü'); };
    await R.git(p, '#/takvim'); await p.fill('#yeniT', '2026-12-28'); await p.fill('#yeniA', 'Robot veli günü'); await p.click('#ekleBtn');
    if (!await var_()) y.push('eklenen tarih listede yok'); await p.reload(); await p.waitForSelector('#icerik *'); if (!await var_()) return [...y, 'uygulama kapanıp açılınca eklenen tarih kayboluyor'].join('; ');
    await p.locator('[data-osil]').first().click(); await p.reload(); await p.waitForSelector('#icerik *'); if (await var_()) y.push('silinen tarih geri geliyor');
    return y.join('; ');
  });
  return R.denemeler(tarayici, T, o);
};
if (require.main === module) require('./robot').tekBasina(module.exports);
