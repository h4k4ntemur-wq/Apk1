// Acemi kullanıcı: yanlış yazar, yarım doldurur, iki kez basar, vazgeçer. Sonuç bir profil gibi raporlanır.
const o = { id: 'acemi', baslik: 'Acemi kullanıcı (telefonla arası iyi olmayan öğretmen)', tarih: '2026-10-19T10:00:00' };
// [yazdığı, aradığı evrak(lar)]
const ARAMALAR = [['zumre', 'zumre'], ['ZÜMRE TUTANAGI', 'zumre'], ['zümre tutnağı', 'zumre'], ['zümre lazım bana', 'zumre'], ['yillik plan', 'yillik-plan'], ['yılık plan', 'yillik-plan'], ['yıllıkplan', 'yillik-plan'], ['7. sınıf türkçe planı', 'yillik-plan'],
  ['sok', 'sok'], ['şube öğretmenler', 'sok'], ['veli toplantisi', 'veli-toplanti'], ['velilerle toplantı yapıcam', 'veli-toplanti'], ['veli imza', 'veli-katilim'], ['kulup plani', 'kulup-plan'], ['klüp planı', 'kulup-plan'], ['klub yıllık planı', 'kulup-plan'],
  ['izin almak istiyorum', 'd-mazeret'], ['yarın gelemicem', 'd-mazeret|d-saglik|d-rapor|d-saatlik'], ['hastayım rapor aldım', 'd-saglik|d-rapor'], ['mazaret izni', 'd-mazeret'], ['babam vefat etti', 'd-olum'], ['dedem öldü', 'd-olum'], ['cenaze izni', 'd-olum'], ['eşim doğum yaptı', 'd-babalik'], ['düğünüm var', 'd-evlilik'], ['taşındım', 'd-adres'], ['dilekce', '*dilekçe|izin'], ['bep', 'bep-plan'], ['kaynastirma ogrencisi plani', 'bep-plan'], ['kaynaştırma planı', 'bep-plan'], ['yarın gelemeyeceğim', 'd-mazeret|d-saglik|d-rapor|d-saatlik'],
  ['günlük plan', 'gunluk-plan'], ['gunluk pilan', 'gunluk-plan'], ['ögrenci tanıma fişi', 'ogrenci-bilgi'], ['nobet', '*nöbet'], ['not cizelgesi', '#/cizelge|puan'], ['sinav analizi', '#/sinav'], ['yazılı sonuçlarını analiz et', '#/sinav'], ['ek ders ucreti', '#/ekders'], ['defteri doldur', '#/defter'], ['ne doldurcam deftere', '#/defter'], ['10 kasim', '*kasım|atatürk'], ['ogretmenler gunu', '*öğretmenler günü']];
async function acemi(tarayici, R) {
  const profil = require('./profiller')[0], B = [];
  const dene = async (k, ad, f, bos) => {
    const x = { k, grup: 'Acemi', ad, s: k, neden: 'Acemi kullanıcı', durum: 'hazır', sorunlar: [] }, { p, ctx, hatalar } = await R.ac(tarayici, o.tarih);
    try { if (!bos) await R.profilDoldur(p, profil); const y = await f(p); [].concat(y || []).forEach(m => x.sorunlar.push(m)); }
    catch (e) { x.sorunlar.push(['hata', 'Robot takıldı: ' + e.message.split('\n')[0]]); }
    hatalar.slice(0, 3).forEach(h => x.sorunlar.push(['hata', h])); if (x.sorunlar.length) x.durum = 'sorunlu'; B.push(x); await ctx.close();
  };
  const yaz = async (p, s) => { await p.fill('#shGiris', s); await p.keyboard.press('Enter'); await R.bekle(p, 140); };
  const yeni = async p => { await R.git(p, '#/asistan'); await p.click('#shYeni'); await R.bekle(p, 40); };
  const cevap = async p => (await p.$$eval('.sh-msj.bot:not(.sh-yaziyor) .sh-km', l => l.map(x => x.innerText.trim()))).pop() || '';
  await dene('arama', 'Yanlış ya da gündelik yazınca evrakı bulma (' + ARAMALAR.length + ' deneme)', async p => {
    const s = [];
    for (const [soz, hedef] of ARAMALAR) {
      await yeni(p); await yaz(p, soz);
      const h = await p.evaluate(() => location.hash), c = h === '#/asistan' ? await p.$$eval('[data-sb]', l => l.map(x => [x.getAttribute('data-sb'), x.textContent.trim()])) : [];
      const id = await p.evaluate(() => [...document.querySelectorAll('.sh-msj.sen')].map(x => x.innerText).pop() || ''), son = h === '#/asistan' ? await cevap(p) : '';
      const ids = hedef.replace(/^\*/, ''), re = new RegExp(ids, 'i');
      let ok = hedef[0] === '#' ? re.test(h) || c.some(x => re.test(x[0])) || re.test(son) : re.test(h) || c.some(x => hedef[0] === '*' ? re.test(x[1]) : ids.split('|').includes(x[0].replace(/^s:/, ''))) || (hedef[0] === '*' && re.test(son));
      if (!ok && hedef[0] !== '*' && hedef[0] !== '#' && h === '#/asistan') { const adlar = await p.evaluate(l => l.map(i => (Sablonlar.bul(i) || {}).ad).filter(Boolean), ids.split('|')); const log = await p.locator('.sh-log').innerText(); ok = !/bulamad/i.test(son) && adlar.some(a => log.toLocaleLowerCase('tr').includes(a.toLocaleLowerCase('tr'))); }
      if (/Hangi belge lazım/.test(son)) ok = hedef[0] === '*'; // günü tanıdı, evrak türünü soruyor
      if (!ok) s.push('“' + soz + '” yazınca ' + (h !== '#/asistan' ? '“' + await p.locator('#ust h1').innerText() + '” sayfası açıldı' : c.length ? 'şunlar çıktı: ' + c.slice(0, 3).map(x => x[1].replace(/\s+/g, ' ')).join(', ') : 'cevap: ' + son.replace(/\n+/g, ' ').slice(0, 110)));
    }
    return s.map(m => ['arama', m]);
  });
  await dene('sinif-yazimi', 'Sınıfı farklı yazma: 7a, 7-a, yedi a, 7 a sınıfı', async p => {
    const s = [];
    for (const w of ['7a', '7-a', '7 a', 'yedi a', '7/A sınıfı']) { await yeni(p); await yaz(p, 'veli toplantısı tutanağı'); if (await p.locator('[data-sb="s:veli-toplanti"]').count()) { await p.click('[data-sb="s:veli-toplanti"]'); await R.bekle(p, 60); }
      if (!/sınıf/i.test(await cevap(p))) { s.push(['hata', 'Sınıf sorusu gelmedi: ' + (await cevap(p)).slice(0, 60)]); break; }
      await yaz(p, w); for (let n = 0; n < 12 && !await p.locator('.sh-son').count(); n++) { const c = p.locator('[data-sh]'); if (await c.count()) await c.first().click(); else await yaz(p, '19.10.2026'); await R.bekle(p, 60); }
      if (!await p.locator('#shOnizle').count()) { s.push(['hata', 'Sınıfa “' + w + '” yazınca evrak tamamlanmadı']); continue; }
      await p.click('#shOnizle'); await R.onizlemeBekle(p); const b = (await R.belgeOku(p)).metin; if (!/7\/A(?! sınıfı SINIFI)/.test(b)) s.push(['hata', 'Sınıfa “' + w + '” yazınca belgeye aynen geçiyor: ' + ((new RegExp('.{0,20}' + w + '.{0,20}', 'i').exec(b) || [''])[0])]); }
    return s;
  });
  await dene('bos-mesaj', 'Boş, anlamsız ve çok uzun mesaj', async p => {
    const s = []; await yeni(p); const n = await p.locator('.sh-msj').count(); await yaz(p, '   '); if (await p.locator('.sh-msj.sen').count()) s.push(['hata', 'Boş mesaj gönderiliyor']);
    for (const w of ['asdfgh', '?', '👍', 'selam nasılsın', 'https://mufredat.meb.gov.tr/ProgramDetay.aspx?PID=1234567890abcdefghijklmnop']) { await yeni(p); await yaz(p, w); const c = await cevap(p), sec = await p.locator('[data-sb], .cip').count(); if (!c) s.push(['hata', '“' + w.slice(0, 15) + '” yazınca hiç cevap yok']); else if (!sec && !/yaz|seç/i.test(c)) s.push(['secenek', '“' + w.slice(0, 15) + '” yazınca öğretmene çıkış yolu göstermiyor: ' + c.slice(0, 80)]); const t = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (t > 2) s.push(['hata', 'Uzun kelime ekranı yana taşırıyor (+' + t + ' px)']); }
    return s;
  });
  await dene('fikir', 'Soruların ortasında fikir değiştirme ve sayfadan çıkıp dönme', async p => {
    const s = []; await yeni(p); await yaz(p, 'zümre tutanağı'); const c1 = p.locator('[data-sb="s:zumre"]'); if (await c1.count()) { await c1.click(); await R.bekle(p, 60); }
    await yaz(p, 'vazgeçtim, veli toplantısı tutanağı lazım'); const log = await p.locator('.sh-log').innerText(); const son = await cevap(p);
    if (!/veli/i.test(son) && !await p.locator('[data-sb^="s:veli"]').count()) s.push(['hata', 'Soru sırasında “vazgeçtim, veli toplantısı tutanağı lazım” yazınca bunu cevap sanıyor ve sıradaki soruya geçiyor: ' + son.split('\n')[0].slice(0, 70)]);
    await yeni(p); await yaz(p, 'zümre tutanağı'); if (await c1.count()) { await c1.click(); await R.bekle(p, 60); } const b = p.locator('[data-sh]'); if (await b.count()) { await b.first().click(); await R.bekle(p, 60); }
    const once = await p.locator('.sh-msj').count(); await R.git(p, '#/takvim'); await R.git(p, '#/asistan'); if (await p.locator('.sh-msj').count() < once) s.push(['hata', 'Başka sayfaya bakıp dönünce asistandaki cevaplar siliniyor']);
    await p.reload(); await R.bekle(p, 300); await R.git(p, '#/asistan'); if (await p.locator('.sh-msj').count() < once) s.push(['hata', 'Uygulama kapanıp açılınca asistandaki yarım kalan iş siliniyor']);
    return s;
  });
  await dene('cift', 'Kaydet’e art arda iki kez basma', async p => { await R.git(p, '#/form/zumre/yeni'); await p.evaluate(() => { const b = document.querySelector('#kaydetBtn'); b.click(); b.click(); }); await R.bekle(p, 200); await R.git(p, '#/belgeler'); const n = await p.locator('.satir.belge').count(); return n > 1 ? [['hata', 'Kaydet’e iki kez basınca ' + n + ' ayrı kayıt oluşuyor']] : n ? [] : [['hata', 'Kayıt oluşmadı']]; });
  await dene('bos-profil', 'Hiç bilgi girmeden evrak hazırlama', async p => { await R.git(p, '#/form/zumre/yeni'); const uyari = /bilgisi eksik/i.test(await p.locator('body').innerText()); await p.click('#onizleBtn'); await R.onizlemeBekle(p); const b = (await R.belgeOku(p)).metin; const s = []; if (/undefined|null|NaN/.test(b)) s.push(['hata', 'Belgede “undefined/null” yazıyor']);
    if (!uyari) s.push(['secenek', 'Okul ve ad boşken “bilgilerini gir” uyarısı yok']); return s; }, true);
  await dene('kaydetmeden', 'Bilgilerim sayfasını doldurup Kaydet’e basmadan çıkma', async p => { await R.git(p, '#/profil'); await p.fill('#p_ogretmen', 'Ali Salih'); await p.fill('#o_0_okul', 'Deneme Ortaokulu'); await p.click('#ustSol'); await R.bekle(p, 150); const t = await p.locator('body').innerText(); await R.git(p, '#/profil'); return (await p.inputValue('#p_ogretmen')) !== 'Ali Salih' && !/kaydedilmedi|kaydetmeden/i.test(t) ? [['hata', 'Bilgilerim doldurulup Kaydet’e basılmadan çıkılırsa uyarı vermeden hepsi siliniyor']] : []; }, true);
  await dene('dilekce-cevap', 'Dilekçe sorularına günlük dille ya da yanlış cevap verme', async p => {
    const s = [], bitir = async (soz, id, cevaplar) => { await yeni(p); await yaz(p, soz); const c = p.locator('[data-sb="s:' + id + '"]'); if (await c.count()) { await c.click(); await R.bekle(p, 100); } for (const y of cevaplar) if (!await p.locator('.sh-son').count()) await yaz(p, y);
      if (!await p.locator('.sh-son').count()) return ''; await p.click('#shOnizle'); await R.onizlemeBekle(p); return (await R.belgeOku(p)).metin; };
    const kalan = []; for (const d of ['haftaya pazartesi', 'cuma', 'ayın 21i', '32.13.2026', 'bilmiyorum']) if ((await bitir('evlilik izni', 'd-evlilik', ['26 aralık', d])).includes(d + ' tarihinden')) kalan.push('“' + d + '”');
    if (kalan.length) s.push(['hata', 'Tarih sorusuna yazılanı tarihe çevirmeden dilekçeye koyuyor: ' + kalan.join(', ')]);
    const dunCevap = await bitir('nöbet raporu', 'nobet-raporu', ['dün', 'Bahçe', 'boş geç']); if (!dunCevap) s.push(['hata', '“Nöbet hangi gündü?” sorusuna “dün” yazınca anlamıyor']);
    if (/\nboş geç/.test(await bitir('nöbet raporu', 'nobet-raporu', ['bugün', 'Bahçe', 'boş geç']))) s.push(['hata', 'Asistan “boş geç” diyor ama “boş geç” yazınca bu söz rapora yazılıyor']);
    if (/gün gün/.test(await bitir('sağlık raporu bildirimi', 'd-rapor', ['bugün', '3 gün', 'Devlet hastanesi']))) s.push(['hata', 'Rapor süresine “3 gün” yazınca belgede “3 gün gün” çıkıyor']);
    return s;
  });
  await dene('silme', 'Belgeyi yanlışlıkla silme', async p => { await R.git(p, '#/form/zumre/yeni'); await p.click('#kaydetBtn'); await R.git(p, '#/belgeler'); let sordu = false; p.on('dialog', d => { sordu = true; d.dismiss(); }); const b = p.locator('.satir.belge button, [data-sil]').last(); if (!await b.count()) return [['hata', 'Silme tuşu bulunamadı']]; await b.click(); await R.bekle(p, 200); const n = await p.locator('.satir.belge').count(); return !n && !sordu && !/geri al/i.test(await p.locator('body').innerText()) ? [['hata', 'Belge tek dokunuşla, sormadan siliniyor']] : []; });
  return { ...o, profil: { not: [] }, belgeler: B };
}
module.exports = acemi;
if (require.main === module) (async () => { const R = require('./robot'), t = await R.chromium.launch(); const s = await acemi(t, R); s.belgeler.forEach(x => { console.log((x.sorunlar.length ? '✗ ' : '✓ ') + x.ad); x.sorunlar.forEach(y => console.log('   - ' + y[1])); }); await t.close(); })();
