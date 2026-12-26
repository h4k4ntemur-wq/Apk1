// Öğretmen Dosyası testi: her alt başlıkta evrak tek tek hazırlanıp ekleniyor mu, eklenen işaretli geliyor mu, eski evrak kendiliğinden gelmiyor mu?
// Uygulamadaki işaretler: başlık data-dosya-baslik, hazırla düğmesi data-dosya-hazirla, sondaki düğme data-dosya-ekle, eklenen evrakın kutusu data-dosya-ek
// Kullanım: node dosya-test.js [profil-id ...]
const R = require('./robot'), profiller = require('./profiller');
module.exports = async (tarayici, o) => {
  const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih), y = [], ac = async () => { await R.git(p, '#/dosya'); await R.bekle(p, 200); };
  const kutular = () => p.$$eval('[data-dosya-ek]', l => l.map(e => ({ id: e.dataset.dosyaEk, secili: (e.matches('input') ? e : e.querySelector('input') || e).checked === true })));
  const basliklar = () => p.$$eval('[data-dosya-baslik]', l => l.map(e => ({ k: e.dataset.dosyaBaslik, ad: e.innerText.split('\n').find(x => x.trim().length > 2) || e.dataset.dosyaBaslik })));
  const baslik = async k => { const b = p.locator('[data-dosya-baslik="' + k + '"]').first(), h = b.locator('[data-dosya-hazirla]').first(); if (!await h.isVisible().catch(() => false)) { const s = b.locator('summary, button').first(); await (await s.count() ? s : b).click(); await R.bekle(p, 150); } return b; };
  try { await R.profilDoldur(p, o);
    // 1. Önceden hazırlanmış evrak dosyaya kendiliğinden girmemeli
    for (const f of ['yillik-plan', 'bep-plan']) { await R.git(p, '#/form/' + f + '/yeni'); await R.bekle(p, 700); await p.click('#onizleBtn'); await R.onizlemeBekle(p); }
    await ac(); const B = await basliklar(); if (!B.length) return ['Alt başlıklı yeni düzen bu sürümde yok'];
    if ((await kutular()).length) y.push('Daha önce hazırlanan evrak dosyaya kendiliğinden eklenmiş');
    if (/^[1-9]\d*\//m.test(await p.locator('#icerik').innerText())) y.push('Dosya boşken sayaç sıfır değil');
    // 2. Her başlıkta iki evrak tek tek hazırlanıp eklenir
    let toplam = 0; for (const b of B) for (let n = 0; n < 2; n++) { await ac(); const e = await baslik(b.k), h = e.locator('[data-dosya-hazirla]'), adet = await h.count(); if (!adet) { if (!n) y.push(b.ad + ': hazırla düğmesi yok'); break; } if (n && adet < 2 && !/bep|gun|sosyal|egzersiz|dyk/i.test(b.k)) break;
      await h.nth(Math.min(n, adet - 1)).click(); await R.bekle(p, 300);
      for (let i = 0; i < 14 && !await p.locator('[data-dosya-ekle]').count(); i++) { const s = p.locator('#onizleBtn, .sh-gec, .sh-secenek, .sh-cip').filter({ visible: true }).last(); if (await s.count()) await s.click().catch(() => {}); await R.bekle(p, 250); }
      if (!await p.locator('[data-dosya-ekle]').count()) { y.push(b.ad + ': evrak hazırlandıktan sonra “Dosyaya ekle” çıkmıyor'); break; }
      await p.locator('[data-dosya-ekle]').last().click(); await R.bekle(p, 250); await ac(); const K = await kutular();
      if (K.length !== toplam + 1) { y.push(b.ad + ': ekle deyince ' + (K.length - toplam) + ' evrak eklendi, bir olmalıydı'); toplam = K.length; break; } toplam++; if (K.some(x => !x.secili)) y.push(b.ad + ': eklenen evrak işaretli gelmiyor'); }
    // 3. İşareti kaldırılan evrak toplu dosyaya girmez, silinmez; sayfadan çıkıp dönünce hatırlanır
    const K = await kutular(); if (K.length > 1) { const once = await p.evaluate(() => JSON.parse(localStorage.oe_belgeler).length); await baslik(await p.$eval('[data-dosya-ek]', e => e.closest('[data-dosya-baslik]').dataset.dosyaBaslik)); await p.locator('[data-dosya-ek]').first().click(); await R.bekle(p, 150); await R.git(p, '#/'); await ac(); const L = await kutular();
      if (L.length !== K.length || L.filter(x => x.secili).length !== K.length - 1) y.push('Kaldırılan işaret hatırlanmıyor'); if (await p.evaluate(() => JSON.parse(localStorage.oe_belgeler).length) !== once) y.push('İşareti kaldırınca belge siliniyor');
      const kalan = L.filter(x => x.secili).length; await R.git(p, '#/dosya-toplu'); await R.bekle(p, 2500); const ic = await p.locator('#icerik').innerText(), sayi = +((ic.match(/(\d+) evrak/) || [])[1] || NaN); if (sayi && sayi !== kalan) y.push('Toplu dosyada ' + sayi + ' evrak var, işaretli olan ' + kalan); }
  } catch (e) { y.push('Robot takıldı: ' + e.message.split('\n')[0]); } finally { await ctx.close(); }
  return [...new Set([...y, ...hatalar.slice(0, 3)])];
};
if (require.main === module) (async () => { const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['bilisim-ortaokul', 'sinif-2', 'okul-oncesi'], t = await R.baslat(), t0 = Date.now();
  const S = await Promise.all(ids.map(async id => [id, await module.exports(t, profiller.find(x => x.id === id))])); await t.close(); S.forEach(([id, y]) => console.log(id + ': ' + (y.length ? '✗ ' + y.join('\n  ✗ ') : 'temiz'))); console.log(Math.round((Date.now() - t0) / 1000) + ' sn'); process.exitCode = S.some(x => x[1].length) ? 1 : 0; })();
