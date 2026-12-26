// Robotun elleri: uygulamayı telefondaki öğretmen gibi kullanır (yazar, dokunur, seçer, indirir).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const WWW = path.resolve(process.env.WWW || path.join(__dirname, '../app/src/main/assets/www'));
const ADRES = 'file://' + WWW + '/index.html';
const bekle = (p, ms) => p.waitForTimeout(ms);

// hazirlik: [işlev, bilgi], uygulama açılmadan önce sayfada çalışır (telefon taklidi)
async function ac(tarayici, tarih, hazirlik) {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', reducedMotion: 'reduce', acceptDownloads: true });
  const p = await ctx.newPage(), hatalar = []; p.setDefaultTimeout(10000);
  await p.clock.install({ time: new Date(tarih + '+03:00') });
  await p.addInitScript(() => { window.__shHizli = true; window.print = () => { window.__yazdir = (window.__yazdir || 0) + 1; }; });
  if (hazirlik) await p.addInitScript(...hazirlik);
  p.on('pageerror', e => hatalar.push('JS hatası: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') hatalar.push('Konsol: ' + m.text()); });
  await p.goto(ADRES); await p.waitForSelector('#icerik *');
  return { p, ctx, hatalar };
}
async function git(p, h) { await p.evaluate(h => { if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; }, h); await bekle(p, 60); }
const metin = (p, s) => p.locator(s).innerText();

// Profili ilk açılıştaki ekrandan doldurur; bulamadığı seçenekleri döndürür
async function profilDoldur(p, o) {
  const not = [];
  await git(p, '#/profil'); await p.waitForSelector('#p_ogretmen');
  await p.fill('#p_ogretmen', o.ad); await p.fill('#p_unvan', o.unvan);
  await p.selectOption('#p_kademe', o.kademe);
  const br = await p.$$eval('#p_brans option', l => l.map(x => x.textContent));
  if (br.includes(o.brans)) await p.selectOption('#p_brans', o.brans); else not.push('Branş listede yok: ' + o.brans);
  for (const d of o.dersler) {
    const c = p.locator('[data-ders]').filter({ hasText: new RegExp('^' + d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') });
    if (!await c.count()) { not.push('Ders listede yok, elle eklendi: ' + d); await p.fill('#dersEkle', d); await p.click('#dersEkleBtn'); continue; }
    if (!/secili/.test(await c.first().getAttribute('class'))) await c.first().click();
  }
  const dersSayisi = await p.locator('[data-ders]').count();
  for (const k of ['okul', 'il', 'ilce', 'mudur', 'mudurYrd']) await p.fill('#o_0_' + k, o[k] || '');
  if (o.okul2) { await p.click('#okulEkleBtn'); for (const k of ['okul', 'il', 'ilce', 'mudur', 'mudurYrd']) await p.fill('#o_1_' + k, o.okul2[k] || ''); }
  await p.fill('#p_siniflar', o.siniflar); await p.fill('#p_rehberSinif', o.rehber || ''); await p.fill('#p_zumre', o.zumre || '');
  await p.fill('#p_telefon', o.telefon); await p.fill('#p_adres', o.adres);
  await p.click('#pKaydet'); await bekle(p, 80);
  return { not, dersSayisi, kayit: await p.evaluate(() => JSON.parse(localStorage.oe_profil)) };
}

// Sınıfın öğrenci listesini Sınıflarım ekranından yazar
async function ogrenciEkle(p, sinif, liste) {
  await git(p, '#/siniflar'); const v = p.locator('#icerik a.satir', { hasText: sinif });
  if (await v.count()) await v.first().click(); else { await p.fill('#yeniSinif', sinif); await p.click('#sinifEkle'); }
  await p.waitForSelector('#sOgr'); await p.fill('#sOgr', liste); await p.click('#sKaydet'); await bekle(p, 150);
}

// Seçeneksiz sorulara öğretmenin yazacağı cevaplar
const YAZARAK = [[/sınıf/i, '7/A'], [/hangi hafta/i, 'bu hafta'], [/hangi gün|tarih|gündü|ne zaman/i, 'bugün'], [/boş geç|bilmiyorsan/i, 'boş geç'], [/adı soyadı|öğrenci/i, 'Deniz Yılmaz'], [/işletme/i, 'Yıldız Bilgisayar'], [/nöbet yeri/i, 'Bahçe'], [/gezi yeri|nereye/i, 'Anıtkabir'], [/alan/i, 'Bilişim Teknolojileri'], [/adres/i, 'Yeni Mah. Gül Sok. No: 5 Ankara']];
const uyar = (cev, o) => Object.values(cev || {}).some(c => c instanceof RegExp ? c.test(o) : c === o);
// Asistana öğretmenin cümlesini yazar, çıkan soruları bildiği cevaplarla yanıtlar
async function asistanla(p, i) {
  const r = { soru: 0, dokunma: 1, notlar: [], sorular: [] };
  await git(p, '#/asistan'); await p.click('#shYeni'); await bekle(p, 40);
  await p.fill('#shGiris', i.soz); await p.keyboard.press('Enter'); await bekle(p, 90);
  if (typeof i.s === 'string' && i.s[0] === '#') {
    for (let n = 0; n < 2; n++) {
      if ((await p.evaluate(() => location.hash)).startsWith(i.s)) { r.acildi = true; return r; }
      const c = p.locator('[data-sb="p:' + i.s + '"]');
      if (await c.count()) { r.secim = await p.locator('[data-sb]').count(); await c.click(); r.dokunma++; }
      await bekle(p, 150);
    }
    r.acildi = (await p.evaluate(() => location.hash)).startsWith(i.s);
    if (!r.acildi) r.yerine = await sonBot(p);
    return r;
  }
  // Asistan soru sormak yerine başka bir sayfaya attıysa: öğretmen orada kendi arar
  const sayfaya = async () => { await bekle(p, 160); return (await p.evaluate(() => location.hash)) !== '#/asistan'; };
  const sayfadaAra = async () => {
    r.sayfa = await p.locator('#ust h1').innerText(); if (i.s === null) { r.yanlis = [r.sayfa]; return r; }
    const a = p.locator('#icerik a[href="#/form/' + i.s + '/yeni"]'); if (!await a.count()) { r.yanlis = [r.sayfa]; return r; }
    r.notlar.push('“' + i.soz + '” yazınca asistan soru sormadı, “' + r.sayfa + '” sayfasına gönderdi; evrak orada yeniden seçiliyor');
    await a.click(); r.dokunma++; r.formda = r.hazir = true; r.elle = []; await p.waitForSelector('#form'); return r; };
  if (await sayfaya()) return sayfadaAra();
  const adaylar = await p.$$eval('[data-sb]', l => l.map(x => ({ id: x.getAttribute('data-sb'), ad: x.textContent })));
  if (adaylar.length && await p.locator('.sh-log').innerText().then(t => /bulamad/i.test(t))) { r.bulunamadi = true; return r; }
  if (adaylar.length) {
    r.secim = adaylar.length;
    const h = adaylar.find(a => a.id === 's:' + i.s) || (i.cev && i.cev.gun && adaylar.find(a => a.id === 'g:' + i.cev.gun));
    if (!h) { r.yanlis = adaylar.map(a => a.ad); return r; }
    await p.click('[data-sb="' + h.id + '"]'); r.dokunma++; await bekle(p, 60);
    if (await sayfaya()) return sayfadaAra();
  }
  const izin = i.s === null;
  if (izin) { r.yanlis = [await p.locator('.sh-msj.sen').last().innerText()]; return r; }
  for (let n = 0; n < 25; n++) {
    if (await p.locator('.sh-son').count()) break;
    const sec = await p.$$eval('[data-sh]', l => l.map(x => ({ o: x.getAttribute('data-sh'), oneri: x.classList.contains('onerilen') })));
    const soru = await sonBot(p); if (/^Kaçıncı sınıf/i.test(soru)) r.sinifSecenek = sec.map(x => x.o); r.soru++; r.dokunma++; r.sorular.push(soru + ' [' + sec.length + ' seçenek]');
    const h = sec.find(x => uyar(i.cev, x.o));
    if (h) await p.click('[data-sh="' + h.o.replace(/"/g, '\\"') + '"]');
    else {
      // Soruyu metninden değil, seçeneklerinden ve öğretmenin bildiği cevaptan tanır
      const k = /^Hangi kulüp\?/i.test(soru) ? 'kulup' : /^Hangi ders\?/i.test(soru) ? 'ders' : /^Kaçıncı sınıf/i.test(soru) ? 'sinif' : /^Hangi gün/i.test(soru) ? 'gun' : /^Hangi (zümre toplantısı|dönem)/i.test(soru) ? 'donem' : null;
      const istek = k && i.cev && i.cev[k];
      if (istek && sec.length) r.notlar.push('“' + soru + '” sorusunda aradığı seçenek yok: ' + (istek.source || istek));
            if (typeof istek === 'string' && k !== 'gun') { await p.fill('#shGiris', istek); await p.keyboard.press('Enter'); }
      else if (sec.find(x => x.oneri)) await p.click('.cip.onerilen');
      else if (sec.length) await p.locator('[data-sh]').first().click();
      else { const yine = r.sorular.filter(x => x.startsWith(soru)).length > 1; await p.fill('#shGiris', yine && /hafta/i.test(soru) ? 'bugün' : (YAZARAK.find(x => x[0].test(soru)) || [0, 'Deneme'])[1]); await p.keyboard.press('Enter'); }
    }
    await bekle(p, 50);
  }
  r.hazir = await p.locator('.sh-son').count() > 0;
  // Asistan tek eşleşmede doğrudan başlar; başladığı evrak istenen değilse öğretmen yanlış belge alır
  const baslayan = typeof i.s === 'string' && await p.evaluate(id => {
    const s = Sablonlar.liste.find(x => x.id === id), t = document.querySelector('.sh-log').innerText.match(/Tamam, (.+) hazırlayalım/);
    return s && t && !t[1].includes(s.ad) ? t[1] : '';
  }, i.s);
  if (baslayan) r.notlar.push('“' + i.soz + '” yazınca yanlış evrak hazırlandı: ' + baslayan);
  const adlar = r.sorular.map(x => x.replace(/ \[\d+ seçenek\]$/, '')), cift = adlar.filter((x, n) => adlar.indexOf(x) !== n);
  if (cift.length) r.notlar.push('Aynı soru iki kez soruluyor, ilkinde seçenek çıkmıyor: ' + [...new Set(cift)].join(', '));
  r.kapanis = r.hazir ? await sonBot(p, true) : '';
  const m = /yazman gerekenler: (.*?)\.(\s|$)/.exec(r.kapanis); r.elle = m ? m[1].split(', ') : [];
  return r;
}
async function sonBot(p, tam) { const l = await p.$$eval('.sh-msj.bot:not(.sh-yaziyor) .sh-km', (l) => l.map(x => x.innerText.trim())); const s = l[l.length - 1] || ''; return tam ? s : s.split('\n')[0]; }

const DOLDUR = { ogrenci: 'Deniz Yılmaz', no: '125', veli: 'Selin Yılmaz', veliSayisi: '18', temsilci: 'Selin Yılmaz', tani: 'Öğrenme güçlüğü', yer: null, dogum: '2014-05-10', gozlenen: 'Murat Kaya', kiz: '14', erkek: '13', ogretmen: 'Murat Kaya' };
// Asistan bittikten sonra formu açar, öğretmenin bileceği boş alanları yazar ve önizler
async function formVeOnizle(p, i) {
  if (!await p.locator('#form').count()) await p.click('#shForm'); else for (const k of ['ders', 'sinif', 'kulup']) if (i.cev && i.cev[k]) {
    const ss = p.locator('select.serbest-sec[data-hedef="f_' + k + '"]'), el = p.locator('#f_' + k); if (!await el.count()) continue;
    if (await ss.count()) { const op = await ss.locator('option').allInnerTexts(); if (op.includes(i.cev[k])) await ss.selectOption(i.cev[k]); else { await ss.selectOption('__baska'); await el.fill(i.cev[k]); } } else await el.fill(i.cev[k]); }
  await p.waitForSelector('#form'); await bekle(p, 60);
  const alanlar = await p.$$eval('#form .alan', l => l.filter(e => !e.hidden).map(e => {
    const el = e.querySelector('input:not([hidden]),textarea,select:not(.serbest-sec)'); const ss = e.querySelector('select.serbest-sec');
    return { k: e.dataset.k, l: (e.querySelector('label') || {}).textContent, tip: el ? el.type : ss ? 'secim' : 'madde', v: el ? el.value : ss ? ss.value : '' }; }));
  const bos = alanlar.filter(a => a.v === '' && a.tip !== 'madde');
  for (const a of bos) if (DOLDUR[a.k]) { const el = p.locator('#f_' + a.k); if (await el.isVisible()) await el.fill(DOLDUR[a.k]); else a.gizli = true; }
  await p.click('#onizleBtn'); await onizlemeBekle(p);
  return { alanSayisi: alanlar.length, bosAlan: bos.map(a => a.l.trim()) };
}
async function onizlemeBekle(p) { await p.waitForSelector('#sayfa', { timeout: 15000 }); await bekle(p, 40); }
async function belgeOku(p) {
  return p.evaluate(() => {
    const s = document.querySelector('#sayfa');
    const t = [...s.children].map(e => e.tagName === 'TABLE' ? [...e.rows].map(r => [...r.cells].map(c => c.innerText.trim()).join(' | ')).join('\n') : e.innerText).join('\n');
    const satirlar = [...s.querySelectorAll('.b-tablo:not(.cizgisiz) tr')].map(r => [...r.cells].map(c => c.innerText.trim()));
    const tasan = [...s.querySelectorAll('td,th')].filter(c => c.scrollWidth > c.clientWidth + 3).map(c => c.innerText.trim().slice(0, 40));
    return { metin: t, bosUyari: !!document.querySelector('#bosUyari'), satirlar, tasan, yatay: s.classList.contains('yatay-sayfa'), basliklar: [...s.querySelectorAll('th')].map(x => x.innerText) };
  });
}
async function wordIndir(p, klasor, ad) {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#wordKayBtn')]);
  const yol = path.join(klasor, ad + '.docx'); await d.saveAs(yol);
  return { yol, onerilen: d.suggestedFilename(), boyut: fs.statSync(yol).size };
}
// Birbirinden bağımsız denemeleri üçer üçer çalıştırır; sonuç sırası hep aynıdır. Her biri { ad, gecti, ayrinti } döndürür
async function denemeler(tarayici, T, o) {
  const S = T.map(() => []), kuyruk = T.map((t, n) => [t, n]);
  const isci = async () => { let x; while ((x = kuyruk.shift())) {
    const [t, n] = x, { p, ctx, hatalar } = await ac(tarayici, t.tarih || o.tarih, t.hazirlik);
    try { await profilDoldur(p, t.prof || o); const a = await t.f(p, ctx); S[n].push({ ad: t.ad, gecti: !a, ayrinti: a || '' }); }
    catch (e) { S[n].push({ ad: t.ad, gecti: false, ayrinti: 'Robot takıldı: ' + e.message.split('\n')[0] }); }
    if (hatalar.length) S[n].push({ ad: t.ad + ' (hata kaydı)', gecti: false, ayrinti: hatalar.slice(0, 3).join(' | ') });
    await ctx.close(); } };
  await Promise.all([isci(), isci(), isci()]); return S.flat();
}
const baslat = () => chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });
// node dogruluk.js ya da node telefon.js: yalnız o dosyanın testleri
async function tekBasina(f) {
  const t0 = Date.now(), t = await baslat(), S = await f(t, module.exports, path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti'))); await t.close();
  S.forEach(g => console.log(g.gecti ? 'GEÇTİ ' : 'KALDI ', g.ad, g.gecti ? '' : '→ ' + g.ayrinti)); console.log(S.filter(g => g.gecti).length + '/' + S.length + ' geçti, ' + Math.round((Date.now() - t0) / 1000) + ' sn'); process.exitCode = S.every(g => g.gecti) ? 0 : 1;
}
module.exports = { chromium, baslat, denemeler, tekBasina, ac, git, metin, bekle, profilDoldur, ogrenciEkle, asistanla, formVeOnizle, onizlemeBekle, belgeOku, wordIndir };
