// Öğretmen Dosyası testi: dosya boş mu başlıyor, evrak tek tek hazırlanıp ekleniyor mu, eklenen altında işaretli geliyor mu, eski evrak kendiliğinden giriyor mu?
// Uygulamadaki işaretler: data-dosya-hazirla (başlığın anahtarı), #shDosya (asistandaki "Dosyaya ekle"), data-dosya-baslik (altındaki kutular), data-dosya-ek (kutu), data-dosya-ekle (eski evrakı ekle)
// Kullanım: node dosya-test.js [profil-id ...]
const R = require('./robot'), profiller = require('./profiller');
module.exports = async (tarayici, o) => {
  const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih), y = [], ac = async () => { await R.git(p, '#/dosya'); await R.bekle(p, 120); await p.$$eval('details[data-aile]', l => l.forEach(d => { d.open = true; })); };
  const kutular = () => p.$$eval('[data-dosya-ek]', l => l.map(e => ({ id: e.dataset.dosyaEk, k: e.closest('[data-dosya-baslik]').dataset.dosyaBaslik, ad: e.parentElement.innerText, secili: e.checked })));
  const sayac = async () => +(/^(\d+)\/\d+/m.exec(await p.locator('#icerik').innerText()) || [])[1], belge = () => p.evaluate(() => JSON.parse(localStorage.oe_belgeler || '[]').length);
  // birDaha: başlığın altındaki "+ Bir tane daha ekle" (eskisi dosyada kalır); yoksa satırdaki Hazırla / Yeniden hazırla (eskisinin yerine geçer)
  const hazirla = async (k, birDaha) => { await ac(); if (birDaha) await p.locator('[data-dosya-baslik="' + k + '"] [data-bir-daha]').first().click(); else await p.locator('[data-dosya-hazirla]').evaluateAll((l, k) => l.find(e => e.dataset.dosyaHazirla === k).click(), k); await R.bekle(p, 300); if (!/asistan/.test(p.url())) return 'ekran';
    for (let i = 0; i < 25 && !await p.locator('#shDosya').count(); i++) { const g = p.locator('#shGec'), s = p.locator('[data-sh]'); if (await g.count()) await g.click().catch(() => {}); else if (await s.count()) await s.first().click().catch(() => {}); await R.bekle(p, 200); }
    // Sıradaki eksik varsa iki düğme çıkar: "ekle, sıradakine geç" ve "ekle, listeye dön"; test listeye döner
    if (!await p.locator('#shDosya').count()) return 'yok'; await p.click(await p.locator('#shDosyaDon').count() ? '#shDosyaDon' : '#shDosya'); await R.bekle(p, 250); return 'eklendi'; };
  let denenen = 0; try { await R.profilDoldur(p, o); await ac(); if (!await p.locator('[data-dosya-hazirla]').count()) return { y: ['Yeni düzen bu sürümde yok'], denenen };
    if (await sayac()) y.push('Yeni öğretmende dosya boş başlamıyor');
    // 1. Önceden hazırlanmış evrak dosyaya kendiliğinden girmez, yalnız önerilir
    if (!/okul öncesi/i.test(o.kademe) && !o.pdr) { await R.git(p, '#/form/yillik-plan/yeni'); await R.bekle(p, 600); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await ac(); const K = await kutular(); if (await sayac() || K.some(x => x.secili)) y.push('Daha önce hazırlanan yıllık plan dosyaya kendiliğinden girmiş');
      if (!await p.locator('[data-dosya-ekle]').count()) y.push('Daha önce hazırlanan yıllık plan başlığın altında önerilmiyor'); }
    // 2. Her başlık: hazırla, ekle, altında işaretli gelsin; başka başlık etkilenmesin
    const A = await p.$$eval('[data-dosya-hazirla]', l => l.map(e => e.dataset.dosyaHazirla)); let n = await sayac();
    for (const k of A) { if (o.pdr && /^sok/.test(k)) continue; /* sınıfı elle sorar */ const once = (await (ac().then(kutular))).filter(x => x.secili).length, s = await hazirla(k); if (s === 'ekran') continue; denenen++; if (s === 'yok') { y.push(k + ': hazırlandıktan sonra “Dosyaya ekle” çıkmıyor'); continue; }
      if (!/#\/dosya$/.test(p.url())) y.push(k + ': ekledikten sonra dosyaya dönmüyor'); await ac(); const K = (await kutular()).filter(x => x.secili), kendi = K.filter(x => x.k === k);
      if (K.length !== once + 1 || kendi.length !== 1) y.push(k + ': bir evrak eklendi, dosyada ' + (K.length - once) + ' yeni işaret var'); const d = /^yillik:(.*):(\d+)$/.exec(k); if (d && kendi[0] && !((kendi[0].ad.includes(d[1]) || kendi[0].ad.includes(await p.evaluate(x => App.dersKisa(x), d[1]))) && new RegExp('\\b' + d[2] + '\\b').test(kendi[0].ad))) y.push(k + ': altında başka plan yazıyor: ' + kendi[0].ad.split('\n')[0]);
      const m = await sayac(); if (m < n || m > n + 1) y.push(k + ': sayaç ' + n + ' iken ' + m + ' oldu'); n = m; }
    // 3. Aynı başlığa ikinci evrak: ilki silinmez, ikisi de altında durur (iki belirli gün, iki etkinlik)
    for (const k of ['belirliGun', 'sosyal'].filter(k => A.includes(k))) { const b0 = await belge(); if (await hazirla(k, true) !== 'eklendi') continue; await ac(); const K = (await kutular()).filter(x => x.k === k); if (await belge() <= b0) y.push(k + ': ikinci evrak hazırlanınca ilkinin yerine geçiyor'); else if (K.filter(x => x.secili).length !== 2) y.push(k + ': ikinci evrak ilkinin yanına eklenmiyor'); }
    // 3b. "Yeniden hazırla": yeni belge dosyadaki eskisinin yerine geçer, eskisi Belgelerim'de kalır
    const yk = A.find(k => /^zumre/.test(k)); if (yk) { const b0 = await belge(), once = (await (ac().then(kutular))).filter(x => x.k === yk && x.secili).map(x => x.id); if (once.length === 1 && await hazirla(yk) === 'eklendi') { const son = (await (ac().then(kutular))).filter(x => x.k === yk && x.secili).map(x => x.id);
      if (await belge() <= b0) y.push(yk + ': yeniden hazırlanınca yeni belge kaydedilmiyor'); else if (son.length !== 1 || son[0] === once[0]) y.push(yk + ': yeniden hazırlanan belge eskisinin yerine geçmiyor (dosyada ' + son.length + ' işaretli)'); } }
    // 4. İşareti kaldırılan evrak silinmez, toplu dosyaya girmez; dönünce hatırlanır
    await ac(); const K = await kutular(); if (K.length > 1) { const b0 = await belge(), ilk = K.find(x => x.secili); await p.locator('[data-dosya-ek="' + ilk.id + '"]').first().click(); await R.bekle(p, 150); await R.git(p, '#/'); await ac(); const L = await kutular();
      if (L.find(x => x.id === ilk.id)?.secili !== false) y.push('Kaldırılan işaret hatırlanmıyor ya da evrak listeden kayboluyor'); if (await belge() !== b0) y.push('İşareti kaldırınca belge siliniyor');
      const yarim = await p.locator('.d-yarim').count(), kalan = L.filter(x => x.secili).length - yarim; /* temel bilgisi boş kalan (öğrencisi yazılmamış BEP) toplu dosyaya girmez */ await p.click('#dosyaToplu'); await p.waitForSelector('.toplu', { timeout: 20000 }); const g = await p.locator('.toplu .sayfa-kap').count() - 1; if (g !== kalan) y.push('Toplu dosyada ' + g + ' evrak var, işaretli olan ' + kalan); }
    const dar = await ac().then(() => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); if (dar > 1) y.push('Sayfa yana taşıyor: ' + dar + ' piksel');
  } catch (e) { y.push('Robot takıldı: ' + e.message.split('\n')[0]); } finally { if (process.env.RESIM) { await ac().catch(() => {}); await p.screenshot({ path: process.env.RESIM + o.id + '.jpg', type: 'jpeg', quality: 75, fullPage: true }).catch(() => {}); } await ctx.close(); }
  return { y: [...new Set([...y, ...hatalar.slice(0, 3)])], denenen };
};
if (require.main === module) (async () => { const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['bilisim-ortaokul', 'sinif-2', 'okul-oncesi', 'matematik-lise'], t = await R.baslat(), t0 = Date.now();
  const S = await Promise.all(ids.map(async id => [id, await module.exports(t, profiller.find(x => x.id === id))])); await t.close(); S.forEach(([id, r]) => console.log(id + ' (' + r.denenen + ' evrak): ' + (r.y.length ? '✗ ' + r.y.join('\n  ✗ ') : 'temiz'))); console.log(Math.round((Date.now() - t0) / 1000) + ' sn'); process.exitCode = S.some(x => x[1].y.length) ? 1 : 0; })();
