// Telefon taklidi: tarayıcıya APK'deki "Android" bağlantısının sahtesini koyar, uygulamanın telefona ne söylediğini okur.
// Telefonun kendisini denemez: dosya gerçekten kaydedildi mi, yazıcı ne bastı, bildirim çaldı mı yine gerçek telefonda görülür.
const fs = require('fs'), path = require('path'), W = require('./word'), profiller = require('./profiller');
const KOTLIN = path.resolve(process.env.KOTLIN || path.join(__dirname, '../app/src/main/java/com/hakan/ogretmenevrak/MainActivity.kt'));
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// APK'nin gerçekten sunduğu işlevler ve bilgi türleri: { saveFile: ['string', 'string', 'string'], ... }
function islevler() {
  const tur = { String: 'string', Boolean: 'boolean', Int: 'number', Long: 'number', Double: 'number', Float: 'number' };
  return Object.fromEntries([...fs.readFileSync(KOTLIN, 'utf8').matchAll(/@JavascriptInterface\s+fun\s+(\w+)\(([^)]*)\)/g)].map(m => [m[1], m[2].split(',').filter(x => x.trim()).map(x => tur[x.split(':')[1].trim()] || '?')]));
}
// Sayfada çalışır. Olmayan işlev gerçek telefondaki gibi undefined'dır; yanlış sayıda ya da türde bilgi "hatalı" diye yazılır
function sahteTelefon(I) {
  window.__telefon = []; window.__telefonHata = []; window.Android = {};
  Object.keys(I).forEach(k => { window.Android[k] = (...a) => {
    if (a.length !== I[k].length || a.some((x, n) => I[k][n] !== '?' && typeof x !== I[k][n])) window.__telefonHata.push(k + '(' + a.map(x => typeof x).join(', ') + ')');
    window.__telefon.push([k, ...a]); return k === 'isAndroid' ? true : undefined; }; });
}

module.exports = async function telefon(tarayici, R) {
  const I = islevler(), o = profiller[0], T = [];
  const dene = (ad, f, tarih) => T.push({ ad: 'Telefon: ' + ad, tarih, hazirlik: [sahteTelefon, I], f: async (p, ctx) => {
    await p.evaluate(() => { window.__telefon = []; }); const y = [].concat(await f(p, ctx) || []), h = await p.evaluate(() => window.__telefonHata);
    if (h.length) y.push('Telefona yanlış türde bilgi gönderiliyor: ' + [...new Set(h)].join(', ')); return y.join('; '); } });
  const cagri = (p, ad) => p.evaluate(ad => window.__telefon.filter(x => x[0] === ad), ad), sil = p => p.evaluate(() => { window.__telefon = []; });
  const bas = async (p, dugme, ad) => { await sil(p); await p.click(dugme); await p.waitForFunction(ad => window.__telefon.some(x => x[0] === ad), ad, { timeout: 5000 }).catch(() => {}); return cagri(p, ad); };
  const belge = async (p, id) => { await R.git(p, '#/form/' + id + '/yeni'); await p.waitForSelector('#onizleBtn'); await p.click('#onizleBtn'); await R.onizlemeBekle(p); };
  // Gönderilen dosya doğru adla, doğru türde ve önizlemenin aynısı mı?
  const dosya = async (p, c, is, secici) => {
    if (c.length !== 1) return [is + ' ' + c.length + ' kez çağrıldı']; const [, ad, veri, mime] = c[0], y = [];
    if (!/^[^\\/:*?"<>|]{3,}\.docx$/.test(ad)) y.push(is + ': dosya adı uygun değil: “' + ad.slice(0, 60) + '”'); if (ad.length > 120) y.push(is + ': dosya adı 120 harfi geçiyor, telefon sonunu (.docx) kesiyor');
    if (mime !== DOCX) y.push(is + ': dosya türü yanlış: “' + mime.slice(0, 40) + '”');
    try { const f = W.karsilastir(await W.onizlemeOku(p, secici), W.wordOku(Buffer.from(veri, 'base64'))); if (f) y.push(is + ': ' + f); } catch (e) { y.push(is + ': dosya açılmıyor'); }
    return y; };

  dene('Word kaydedilince doğru dosya doğru adla gidiyor ve açılıyor', async p => { const y = [];
    for (const id of ['zumre', 'yillik-plan', 'd-mazeret']) { await belge(p, id); const k = await bas(p, '#wordKayBtn', 'openFile'), s = await cagri(p, 'saveFile'); y.push(...await dosya(p, s, id + ' kaydetme')); if (JSON.stringify((k[0] || []).slice(1)) !== JSON.stringify((s[0] || []).slice(1))) y.push(id + ': kaydedilen dosya ile açılan dosya aynı değil'); }
    return y; });
  dene('Paylaş aynı belgeyi gönderiyor', async p => { const y = []; for (const id of ['zumre', 'veli-katilim']) { await belge(p, id); y.push(...await dosya(p, await bas(p, '#wordPayBtn', 'shareFile'), id + ' paylaşma')); } return y; });
  dene('PDF yazdırma önizlemedeki sayfa yönüyle açılıyor', async p => { const y = [];
    for (const id of ['zumre', 'yillik-plan']) { await belge(p, id); for (const yon of ['dikey', 'yatay']) { await p.click('[data-yon="' + yon + '"]'); await R.bekle(p, 120); const c = await bas(p, '#pdfBtn', 'printPdfYon');
      if (c.length !== 1) y.push(id + ' ' + yon + ': yazdırma ' + c.length + ' kez çağrıldı'); else { if (c[0][2] !== (yon === 'yatay')) y.push(id + ': ' + yon + ' seçildi, yazdırma öbür yönde açılıyor'); if (!c[0][1].trim() || /\.pdf$/.test(c[0][1])) y.push(id + ': yazdırma adı uygun değil'); } } }
    return y; });
  dene('Haftalar ayrı ayrı ve tek dosyada kaydediliyor', async p => { const y = []; await R.git(p, '#/gunluk-toplu'); await p.waitForSelector('.hafta-sec input'); await R.bekle(p, 400);
    const sec = () => p.$$eval('.hafta-sec input', l => l.forEach((x, i) => { if (x.checked !== i < 3) x.click(); })); await sec(); await sil(p); await p.click('#gtAyri');
    await p.waitForFunction(() => window.__telefon.some(x => x[0] === 'toast' && /kaydedildi/.test(x[1])), null, { timeout: 10000 }).catch(() => y.push('“kaydedildi” bildirimi gelmedi'));
    const n = new Set((await cagri(p, 'saveFile')).map(x => x[1])).size; if (n !== 3) y.push('3 hafta seçildi, ' + n + ' ayrı dosya kaydedildi');
    await R.git(p, '#/gunluk-toplu'); await p.waitForSelector('.hafta-sec input'); await R.bekle(p, 400); await sec(); await p.click('#gtTek'); await p.waitForSelector('.toplu .sayfa', { timeout: 20000 });
    y.push(...await dosya(p, await bas(p, '#tWord', 'saveFile'), 'tek dosya kaydetme', '.toplu .sayfa'), ...await dosya(p, await bas(p, '#tPay', 'shareFile'), 'tek dosya paylaşma', '.toplu .sayfa')); return y; });
  // 28 Aralık'taki iş için 26 ve 28 Aralık sabahı 09.00'da hatırlatma beklenir (saatler Türkiye saatiyle)
  dene('Hatırlatmalar doğru gün ve saate kuruluyor', async p => { const y = [], son = async () => JSON.parse(((await cagri(p, 'setReminders')).pop() || [0, 'null'])[1]);
    const bizim = l => (l || []).filter(x => x.title.includes('Robot işi')).map(x => x.title.split(':')[0] + ' ' + new Date(x.at + 3 * 3600000).toISOString().slice(0, 16)).sort().join(', ');
    await R.git(p, '#/takvim'); if (!await p.isChecked('#hat')) await p.click('#hat', { force: true }); await p.fill('#yeniT', '2026-12-28'); await p.fill('#yeniA', 'Robot işi'); await sil(p); await p.click('#ekleBtn');
    let l = await son(); if (!l) return ['Takvime iş eklenince hatırlatma kurulmuyor'];
    if (bizim(l) !== '2 gün sonra 2026-12-26T09:00, Bugün 2026-12-28T09:00') y.push('28 Aralık’taki işin hatırlatmaları yanlış: ' + (bizim(l) || 'yok'));
    if (new Set(l.map(x => x.id)).size !== l.length) y.push('Aynı numaralı hatırlatmalar birbirini siliyor'); if (l.some(x => !x.title || !x.text || !(x.at > 0))) y.push('Boş ya da tarihsiz hatırlatma var');
    await p.reload(); await p.waitForSelector('#icerik *'); if (!bizim(await son())) y.push('Uygulama yeniden açılınca eklenen işin hatırlatması kurulmuyor');
    await R.git(p, '#/takvim'); await p.locator('[data-osil]').first().click(); if (bizim(await son())) y.push('Silinen işin hatırlatması duruyor');
    await sil(p); await p.evaluate(() => document.querySelector('#hat').click()); l = await son(); if (!l || l.length) y.push('Hatırlatmalar kapatılınca telefondakiler silinmiyor');
    await sil(p); await p.evaluate(() => document.querySelector('#hat').click()); if (!(await cagri(p, 'requestNotifications')).length) y.push('Hatırlatma açılınca bildirim izni istenmiyor'); return y; });
  dene('Geri tuşu önceki sayfaya dönüyor, yalnız anasayfada çıkıyor', async p => { const y = [], geri = async () => { const r = await p.evaluate(() => !!window.onAndroidBack()); await R.bekle(p, 250); return [r, await p.evaluate(() => location.hash || '#/')]; };
    await R.git(p, '#/'); for (const h of ['#/takvim', '#/form/zumre/yeni']) { await p.evaluate(h => { location.hash = h; }, h); await R.bekle(p, 200); }
    for (const h of ['#/takvim', '#/']) { const [r, s] = await geri(); if (!r) return ['Geri tuşu alt sayfadayken uygulamayı kapatıyor']; if (s !== h) y.push('Geri basınca ' + h + ' yerine ' + s + ' açıldı'); }
    if ((await geri())[0]) y.push('Anasayfada geri tuşu uygulamadan çıkmıyor'); return y; });
  dene('Yedek dosyası bütün kayıtlarla gidiyor', async p => { const y = []; await R.git(p, '#/ekders'); await p.fill('#e_haftalik', '12'); await R.git(p, '#/profil'); await p.waitForSelector('#yedekAl');
    const c = await bas(p, '#yedekAl', 'saveFile'); if (c.length !== 1) return ['Yedek ' + c.length + ' kez kaydedildi']; if (!/^[^\\/:*?"<>|]+\.json$/.test(c[0][1]) || c[0][3] !== 'application/json') y.push('Yedeğin adı ya da türü yanlış: ' + c[0][1].slice(0, 60));
    let d; try { d = JSON.parse(Buffer.from(c[0][2], 'base64').toString('utf8')); } catch (e) { return [...y, 'Yedek dosyası okunmuyor']; }
    const k = await p.evaluate(() => Object.keys(localStorage).filter(x => /^oe_/.test(x))), eksik = k.filter(x => !(x in (d.tum || {}))); if (eksik.length) y.push('Yedekte olmayan kayıtlar: ' + eksik.join(', ')); if (!d.profil || d.profil.ogretmen !== o.ad) y.push('Yedekte öğretmenin adı yok'); return y; });
  return R.denemeler(tarayici, T, o);
};
if (require.main === module) require('./robot').tekBasina(module.exports);
