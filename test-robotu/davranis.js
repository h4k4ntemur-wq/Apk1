// Davranış: aynı formu telaşlı, dalgın, vazgeçen bir öğretmen gibi kullanır ve her adımda "yazdıklarım duruyor mu, belgeye geçti mi" diye bakar.
// Kullanım: node davranis.js [profil-id ...] [--form=a,b]
const { gozKur, topla, telefonAc, nabizla, enCok } = require('./gezgin');
const BOZUK = /\bundefined\b|\bNaN\b|\bnull\b|\[object |Invalid Date|&(?:amp|lt|gt|quot|#\d+);/;
// Her yazı alanına ayrı bir işaret yazar; sayı, tarih, düğmeyle seçilen ve otomatik dolan alanlara dokunmaz
const YAZ = `(on) => { const y = []; document.querySelectorAll('#form .alan').forEach((e, n) => { if (e.hidden) return; const a = Sablonlar.bul(location.hash.split('/')[2]).alanlar.find(x => x.k === e.dataset.k) || {}; const i = e.querySelector('input[type=text]:not([hidden]),input:not([type]):not([hidden]),textarea'); if (!i || e.querySelector('.maddeler,.cip-grup.coklu') || e.querySelector('select')) return;
  const w = on + n + " D'Artan & <i>Şık</i>"; i.value = w; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); y.push({ k: e.dataset.k, l: (e.querySelector('label') || {}).textContent.trim(), w, o: on + n, hatirla: !!a.hatirla }); }); return y; }`;
async function formDavran(p, R, id, B) {
  const ekle = (kural, alan, mesaj) => B.push({ kural, yer: id, form: id, alan, mesaj, iz: '' });
  const ac = async () => { await p.evaluate(async id => { const G = __goz; await G.git('#/'); localStorage.removeItem('oe_taslak'); await G.git('#/form/' + id + '/yeni'); await G.ol(() => document.querySelector('#form')); await G.dur(); }, id); };
  const degerler = () => p.evaluate(() => __goz.alanlar().map(a => [a.l, a.v || a.madde])), belgeSayisi = () => p.evaluate(() => JSON.parse(localStorage.oe_belgeler || '[]').length);
  const fark = (a, b) => a.filter(([l, v]) => { const x = b.find(y => y[0] === l); return !x || x[1] !== v; }).map(x => x[0] + ': ' + x[1].slice(0, 40)).slice(0, 3).join('; ');
  const yaz = on => p.evaluate(`(${YAZ})(${JSON.stringify(on)})`), oku = () => p.evaluate(() => { const s = document.querySelector('#sayfa'); return s ? s.innerText : ''; });
  // 1. Yazıp önizleyen: yazdığım her şey belgede mi, harfi harfine mi?
  await ac(); const ilk = await belgeSayisi(), y = await yaz('Zeynep'); await p.evaluate(() => __goz.dur()); const once = await degerler();
  await p.click('#onizleBtn'); await p.waitForSelector('#sayfa'); let m = await oku(); const kucuk = m.toLocaleLowerCase('tr-TR');
  const gecmeyen = y.filter(a => !kucuk.includes(a.o.toLocaleLowerCase('tr-TR'))); gecmeyen.filter(a => !/süre|\(.* için\)/i.test(a.l)).forEach(a => ekle('yazi-gecmiyor', a.l, 'Bu alana yazılan belgede hiç görünmüyor'));
  const bozulan = y.filter(a => !gecmeyen.includes(a) && !kucuk.replace(/\s+/g, ' ').includes("d'artan & <i>şık</i>") && !kucuk.includes('d’artan & <i>şık</i>')); if (bozulan.length) ekle('yazi-bozuluyor', bozulan[0].l, 'Kesme işareti, & ve < > içeren yazı belgede değişiyor');
  // 2. Geri dönen: önce uygulamanın geri tuşu, sonra Düzenle
  for (const [tus, ad] of [['#ustSol', 'geri tuşu'], ['#duzenleBtn', 'Düzenle']]) { if (!await p.locator(tus).count()) { await p.click('#onizleBtn'); await p.waitForSelector('#sayfa'); } await p.click(tus); await p.waitForSelector('#form'); await p.evaluate(() => __goz.dur()); const f = fark(once, await degerler()); if (f) { ekle('donunce-siliniyor', '', 'Önizlemeden ' + ad + ' ile dönünce yazılanlar siliniyor: ' + f); await yaz('Zeynep'); await p.evaluate(() => __goz.dur()); } }
  // 3. Telaşlı: Kaydet'e üç kez basıp yeniden önizleyen. Belgelerim'de tek kayıt olmalı
  await p.evaluate(() => { const k = document.querySelector('#kaydetBtn'); k.click(); k.click(); k.click(); }); await p.click('#onizleBtn'); await p.waitForSelector('#sayfa'); const n = await belgeSayisi() - ilk; if (n !== 1) ekle('cift-kayit', '', 'Aynı form önizlenip kaydedilince Belgelerim’de ' + n + ' kayıt oluşuyor');
  // 4. Ertesi gün: Belgelerim'den açan
  const bid = await p.evaluate(() => JSON.parse(localStorage.oe_belgeler)[0].id); await p.evaluate(async ([id, b]) => { const G = __goz; await G.git('#/belgeler'); await G.git('#/form/' + id + '/' + b); await G.ol(() => document.querySelector('#form')); await G.dur(); }, [id, bid]); let f = fark(once, await degerler()); if (f) ekle('kayit-farkli', '', 'Belgelerim’den açılınca kaydedilenden farklı: ' + f);
  // 5. Başka öğrenci için yeni form açan: eski yazılanlar karışmamalı
  await p.evaluate(async id => { const G = __goz; await G.git('#/'); await G.git('#/form/' + id + '/yeni'); await G.ol(() => document.querySelector('#form')); await G.dur(); }, id); const bilerek = y.filter(a => a.hatirla).map(a => a.l), karisan = (await degerler()).filter(x => /Zeynep\d/.test(x[1]) && !bilerek.includes(x[0])).map(x => x[0]); if (karisan.length) ekle('eski-yazi-karisiyor', karisan[0], 'Yeni form açılınca önceki belgede yazılan geliyor: ' + karisan.join(', '));
  // 6. Yarıda bırakan: telefon uygulamayı kapatırsa
  await yaz('Yarim'); await p.evaluate(() => __goz.dur()); const yarim = await degerler(); await R.bekle(p, 60); await p.reload(); await p.waitForSelector('#form', { timeout: 6000 }).catch(() => {}); await p.evaluate(gozKur); await p.evaluate(() => __goz.dur()); f = y.length ? fark(yarim, await degerler()) : ''; if (f) ekle('taslak-kayip', '', 'Uygulama kapanıp açılınca yarım kalan yazı gelmiyor: ' + f);
  // 7. Hiçbir şey yazmayan: her alanı boşaltıp önizler
  await p.evaluate(() => { document.querySelectorAll('#form input:not([type=checkbox]):not([type=radio]),#form textarea').forEach(i => { if (!i.isConnected) return; i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); }); await p.click('#onizleBtn'); await p.waitForSelector('#sayfa'); m = await oku(); const b = BOZUK.exec(m); if (b) ekle('bos-bozuk', '', 'Her alan boşken belgede bozuk yazı: ' + m.slice(Math.max(0, b.index - 40), b.index + 40).replace(/\s+/g, ' '));
  // 8. Sabırsız: listeden seçer seçmez, plan yüklenmeden önizler; sonuç bekleyenle aynı olmalı
  await ac(); const s = await p.evaluate(() => { const l = __goz.secimler().filter(s => /^(ders|sinif)$/.test(s.k) && s.se.filter(o => o.v !== '__baska').length > 1); return l.map(s => [s.k, s.n, s.se.filter((o, i) => i !== s.i && o.v !== '__baska').pop().v]); });
  for (const [k, n2, v] of s) { const al = bekle => p.evaluate(async ([id, k, n, v, bekle]) => { const G = __goz; await G.git('#/'); localStorage.removeItem('oe_taslak'); await G.git('#/form/' + id + '/yeni'); await G.ol(() => document.querySelector('#form')); await G.dur(); G.sec(k, n, v); if (bekle) await G.dur(); document.querySelector('#onizleBtn').click(); await G.ol(() => document.querySelector('#sayfa')); await G.bekle(120); return document.querySelector('#sayfa').innerText; }, [id, k, n2, v, bekle]);
    const hizli = await al(false), sakin = await al(true); if (hizli !== sakin) ekle('acele-farkli', k === 'ders' ? 'Ders' : 'Sınıf', v + ' seçilip hemen Önizle’ye basılınca belge beklenince çıkandan farklı (' + hizli.length + ' yerine ' + sakin.length + ' harf)'); }
}
async function davranis(tarayici, R, { profiller, formlar, isci = 4 }) {
  const bulgu = [], say = { form: 0 }, isler = profiller.flatMap(o => Array.from({ length: isci }, (_, d) => [o, d]));
  await Promise.all(Array.from({ length: isci }, async () => { let x; while ((x = isler.shift())) { const [o, d] = x; let { p, ctx, hatalar } = await telefonAc(tarayici, R, o);
    const ids = (await p.evaluate(() => Sablonlar.liste.map(s => s.id))).filter((x, n) => (!formlar || formlar.includes(x)) && n % isci === d);
    for (const id of ids) { let n = hatalar.length; const B = []; try { await nabizla(p, formDavran(p, R, id, B)); say.form++; } catch (e) { B.push({ kural: 'takildi', yer: id, form: id, alan: '', mesaj: e.message.split('\n')[0], iz: '' }); await enCok(ctx.close(), 4000, '').catch(() => {}); ({ p, ctx, hatalar } = await telefonAc(tarayici, R, o)); n = 0; }
      hatalar.slice(n).forEach(h => B.push({ kural: 'js-hatasi', yer: id, form: id, alan: '', mesaj: h, iz: h })); bulgu.push(...B.map(b => ({ ...b, profil: o.id }))); }
    await ctx.close(); } }));
  return { bulgu: topla(bulgu), say };
}
module.exports = { davranis };
if (require.main === module) (async () => {
  const R = require('./robot'), L = require('./profiller'), a = process.argv.slice(2), ids = a.filter(x => !x.startsWith('--')), fr = (a.find(x => x.startsWith('--form=')) || '').slice(7), t0 = Date.now(), t = await R.baslat();
  const s = await davranis(t, R, { profiller: L.filter(o => ids.length ? ids.includes(o.id) : o.id === 'turkce-ortaokul'), formlar: fr ? fr.split(',') : null }); await t.close(); require('./gezgin').yazdir(s, t0, 'davranis.json');
})().catch(e => { console.error(e); process.exit(1); });
