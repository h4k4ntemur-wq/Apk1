// Gezgin: her formda her listenin her seçeneğini dener ve gördüğünü genel kurallarla yorumlar.
// Belirli bir hatayı aramaz; "bunda bir gariplik var" diyen bir insanın sorduğu soruları sorar. Kurallar README'de.
// Kullanım: node gezgin.js [profil-id ...]   (boşsa bütün profiller)
const path = require('path'), fs = require('fs');

// ---- Sayfanın içinde çalışan bölüm: seçer, dokunur, okur ----
function gozKur() {
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const ol = async (f, ms = 4000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await bekle(4); } return true; };
  const duz = s => String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
  // Yolda olan MEB planı dosyaları sayılır: plan gelince dolacak alan, boş hâliyle okunmamalı (yavaş makinede yanlış uyarı verir)
  let planYolda = 0;
  const planSay = () => { if (typeof App === 'undefined' || !App.planYukle || App.planYukle.sayan) return; const asil = App.planYukle;
    App.planYukle = (k, cb) => { planYolda++; let bitti = false; return asil(k, () => { try { return cb(); } finally { if (!bitti) { bitti = true; planYolda--; } } }); }; App.planYukle.sayan = true; };
  const git = async h => { planSay(); if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else { location.hash = h; } await bekle(8); };
  const alanlar = () => [...document.querySelectorAll('#form .alan')].filter(e => !e.hidden).map(e => {
    const sec = e.querySelector('select:not(.listeden-ekle)'), yaz = e.querySelector('input:not([hidden]),textarea');
    return { k: e.dataset.k, l: duz((e.querySelector('label') || {}).textContent), secim: !!sec, gizli: (() => { const h = sec && sec.classList.contains('serbest-sec') && document.getElementById(sec.dataset.hedef); return h && h.hidden && sec.value !== '__baska' && h.value !== sec.value ? h.value || '(boş)' : ''; })(), maddeli: !!e.querySelector('.maddeler'),
      v: sec ? duz((sec.selectedOptions[0] || {}).textContent) : yaz ? yaz.value : '', madde: [...e.querySelectorAll('.madde input,.madde textarea')].map(x => x.value).join('\n') };
  });
  // Kurs günü listesinin başındaki boş "Gün" satırı bir seçenek değil, denenmez
  const bosGun = s => +(s.classList.contains('gs-gun') && s.selectedIndex > 0 && !s.options[0].value);
  const secimler = () => [...document.querySelectorAll('#form .alan')].filter(e => !e.hidden).flatMap(e => [...e.querySelectorAll('select:not(.listeden-ekle)')].map((s, n) => ({
    k: e.dataset.k, n, l: duz((e.querySelector('label') || {}).textContent), se: [...s.options].slice(bosGun(s)).map(o => ({ v: o.value, t: duz(o.textContent) })), i: s.selectedIndex - bosGun(s) })));
  const bulSec = (k, n) => { const e = document.querySelector('#form .alan[data-k="' + k + '"]'); return e && !e.hidden ? e.querySelectorAll('select:not(.listeden-ekle)')[n || 0] : null; };
  const sec = (k, n, v) => { const s = bulSec(k, n); if (!s || ![...s.options].some(o => o.value === v)) return false; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); return true; };
  // Belgeyi öğretmenin gördüğü gibi okur: önizlemeye basar, okur, "Düzenle" ile geri döner
  const belge = async () => {
    const d = document.querySelector('#onizleBtn'); if (!d) return null; d.click();
    if (!await ol(() => document.querySelector('#sayfa'))) return null;
    const s = document.querySelector('#sayfa'), satir = [];
    [...s.children].forEach(e => { if (e.tagName === 'TABLE') [...e.rows].forEach(r => satir.push([...r.cells].map(c => duz(c.innerText)).join(' | '))); else duz(e.innerText).split('\n').forEach(x => satir.push(duz(x))); });
    const ad = duz((document.querySelector('.onizle-ust b') || {}).textContent);
    document.querySelector('#duzenleBtn').click(); await ol(() => document.querySelector('#form'));
    return { ad, m: satir.filter(Boolean) };
  };
  // İnsan hızında bekleme: form, plan yüklenip yerine oturana kadar (yazılar art arda üç bakışta aynı kalana kadar) beklenir
  const dur = async () => { planSay(); await ol(() => !planYolda, 8000); let o = '', n = 0, t = performance.now(); while (n < 2 && performance.now() - t < 3000) { await bekle(14); const y = JSON.stringify(alanlar()); n = y === o ? n + 1 : 0; o = y; } };
  window.__goz = { dur, bekle, ol, git, alanlar, secimler, sec, belge };
}
// Bir formu baştan sona gezer: başlangıç hâli, her listenin her seçeneği, başa dönüş
async function formGez([id, sinir]) {
  const G = window.__goz, S = Sablonlar.bul(id), r = { id, ad: S.ad, durumlar: [], listeler: [], donus: [], kayip: [] };
  await G.git('#/form/' + id + '/yeni'); if (!await G.ol(() => document.querySelector('#form'))) return { ...r, acilmadi: true };
  await G.dur();
  const oku = async (secim) => { const a = G.alanlar(), l = G.secimler(), b = await G.belge(); await G.dur();
    // "Düzenle" ile dönünce yazdıklarım ve seçtiklerim duruyor mu?
    if (b) { const y = G.alanlar(), kayip = a.filter(x => { const c = y.find(z => z.k === x.k); return !c || c.v !== x.v || c.madde !== x.madde; }).map(x => x.l + ': ' + (x.v || x.madde).slice(0, 50)); if (kayip.length) r.kayip.push({ secim, kayip }); }
    const d = { secim, alanlar: a, belge: b }; r.durumlar.push(d); r.listeler.push({ secim, l }); return d; };
  await oku(null);
  for (const s of G.secimler()) {
    // Liste uzunsa (77 çıktı, 42 gün) hepsi denenir; sınır yalnız yayın öncesi kısa turda vardır
    let se = s.se.filter(o => o.v !== '__baska'); if (sinir && se.length > sinir) { const adim = se.length / sinir; se = Array.from({ length: sinir }, (_, n) => se[Math.floor(n * adim)]); }
    const ilk = s.se[s.i] && s.se[s.i].v, once = JSON.stringify([G.alanlar()]), onceBelge = await G.belge();
    for (const o of se) { if (o.v === ilk) continue; if (!G.sec(s.k, s.n, o.v)) continue; await G.dur(); await oku({ k: s.k, l: s.l, n: s.n, v: o.v, t: o.t }); }
    if (se.length > 1 && ilk && ilk !== '__baska' && G.sec(s.k, s.n, ilk)) { await G.dur(); const b = await G.belge(), sonra = JSON.stringify([G.alanlar()]);
      if (once !== sonra || JSON.stringify(b) !== JSON.stringify(onceBelge)) { const x = JSON.parse(once)[0], y = JSON.parse(sonra)[0];
        const degisen = x.filter(a => { const c = y.find(z => z.k === a.k); return !c || c.v !== a.v || c.madde !== a.madde; }).map(a => a.l + ': "' + (a.v || a.madde).slice(0, 60) + '" → "' + (((y.find(z => z.k === a.k) || {}).v || (y.find(z => z.k === a.k) || {}).madde || '')).slice(0, 60) + '"');
        const fb = b && onceBelge ? b.m.filter(m => !onceBelge.m.includes(m)).slice(0, 2) : [];
        r.donus.push({ k: s.k, l: s.l, ilk, degisen, fb }); } }
    // Sonraki listeye temiz başla: önceki seçimlerin etkisi karışmasın
    await G.git('#/'); if (typeof App !== 'undefined') { localStorage.removeItem('oe_taslak'); } await G.git('#/form/' + id + '/yeni'); await G.ol(() => document.querySelector('#form')); await G.dur();
  }
  // Ders ile sınıf birbirini etkiler: her ders için çıkan her sınıf ayrıca denenir
  const dersler = G.secimler().find(s => s.k === 'ders'), ds = dersler && G.secimler().find(s => s.k === 'sinif');
  if (ds) for (const o of dersler.se) { if (o.v === '__baska' || !G.sec('ders', dersler.n, o.v)) continue; await G.dur();
    let sl = (G.secimler().find(s => s.k === 'sinif') || { se: [] }).se.filter(x => x.v !== '__baska'); if (sinir) sl = sl.slice(-Math.ceil(sinir / 3));
    for (const x of sl) { const su = G.secimler().find(s => s.k === 'ders'); if (su && su.se[su.i].v !== o.v) { G.sec('ders', dersler.n, o.v); await G.dur(); } if (!G.sec('sinif', ds.n, x.v)) continue; await G.dur(); await oku({ k: 'ders+sinif', l: 'Ders ve sınıf', v: o.v + ' / ' + x.v, t: o.t + ' / ' + x.t, ders: o.t, sinif: x.t }); } }
  return r;
}
module.exports = { gozKur, formGez };

const ADLAR = ['101 Deniz Yılmaz\n102 Ece Kara\n103 Kaan Öz\n104 Mert Ak\n105 Su Aydın\n106 Ali Can\n107 Naz Er', '201 Elif Tan\n202 Yusuf Kurt\n203 Zehra Bal\n204 Emir Koç\n205 Defne Uz\n206 Can Işık\n207 Nil Ay'];
// Öğretmen gibi ilk sınıfının öğrenci listesini girer; listeye bağlı seçenekler ancak o zaman işe yarar
async function sinifListesi(p, R, o) { let n = 0; for (const ad of new Set([(o.siniflar || '').split(',')[0].trim(), (o.rehber || '').trim()])) if (ad) {
  await R.git(p, '#/siniflar'); await p.fill('#yeniSinif', ad); await p.click('#sinifEkle'); await p.waitForSelector('#sOgr'); await p.fill('#sOgr', ADLAR[n++ % 2]); await p.click('#sKaydet'); await R.bekle(p, 80); } }
const KADEME = { 'İlkokul': [1, 4], 'Ortaokul': [5, 8], 'Lise': [9, 12], 'Meslek Lisesi': [9, 12] };
// Öğretmenin telefonu: profili ve sınıf listesi girilmiş, okumaya hazır uygulama. Donarsa yenisi açılır
async function telefonAc(tarayici, R, o, ek) { const s = await R.ac(tarayici, o.tarih); await R.profilDoldur(s.p, o); await sinifListesi(s.p, R, o); await s.p.evaluate(gozKur); if (ek) await s.p.evaluate(ek); return s; }
const enCok = (is, ms, yazi) => { let z; return Promise.race([is, new Promise((_, h) => { z = setTimeout(() => h(new Error(yazi)), ms); })]).finally(() => clearTimeout(z)); };
// İş sürerken uygulamanın nabzına bakar: 12 saniye cevap vermezse öğretmenin göreceği şey donmuş ekrandır
async function nabizla(p, is) { let bitti = false; const nabiz = (async () => { while (!bitti) { await enCok(p.evaluate(() => 1).catch(() => 1), 12000, 'Uygulama dondu, 12 saniye cevap vermedi'); await new Promise(r => setTimeout(r, 500)); } })(); nabiz.catch(() => {}); try { return await Promise.race([is, nabiz.then(() => is)]); } finally { bitti = true; } }
// Formları işçilere paylaştırır. Her form temiz bir uygulamada açılır: önceki formda yazılanlar sonrakini etkilemesin
async function gezgin(tarayici, R, { profiller, sinir = 0, isci = 4, formlar } = {}) {
  const yorumla = require('./yorum'), bulgu = [], say = { form: 0, secenek: 0, hata: 0 }, kuyruk = [];
  for (const o of profiller) kuyruk.push(o);
  const parca = async (o, dilim, adet) => { let { p, ctx, hatalar } = await telefonAc(tarayici, R, o); const ids = (await p.evaluate(() => (Sablonlar.hepsi || Sablonlar.liste || Object.values(Sablonlar).find(Array.isArray)).map(s => s.id))).filter((x, n) => n % adet === dilim && (!formlar || formlar.includes(x)));
    const kd = o.okul2 || /iho|birlestirilmis|ozel|ilk-orta/.test(o.id) ? null : KADEME[o.kademe];
    for (const id of ids) { let n = hatalar.length; try { const r = await nabizla(p, p.evaluate(formGez, [id, sinir])); say.form++; say.secenek += r.durumlar.length; yorumla(r, { kademe: kd }).forEach(b => bulgu.push({ ...b, profil: o.id })); }
      catch (e) { bulgu.push({ kural: 'takildi', yer: id, form: id, alan: '', mesaj: e.message.split('\n')[0], iz: '', profil: o.id }); await enCok(ctx.close(), 4000, '').catch(() => {}); ({ p, ctx, hatalar } = await telefonAc(tarayici, R, o)); n = 0; }
      hatalar.slice(n).forEach(h => bulgu.push({ kural: 'js-hatasi', yer: id, form: id, alan: '', mesaj: h, iz: h, profil: o.id })); }
    await ctx.close(); };
  const isler = profiller.flatMap(o => Array.from({ length: profiller.length < isci ? isci : 1 }, (_, n, a) => [o, n, profiller.length < isci ? isci : 1]));
  await Promise.all(Array.from({ length: isci }, async () => { let x; while ((x = isler.shift())) await parca(...x); }));
  return { bulgu: topla(bulgu), say };
}
// Aynı bulguyu gören öğretmenleri tek satırda toplar
function topla(L) { const M = new Map(); L.forEach(b => { const a = [b.kural, b.yer, b.alan, b.iz].join('|'), v = M.get(a); if (v) { if (!v.profiller.includes(b.profil)) v.profiller.push(b.profil); } else M.set(a, { ...b, profil: undefined, profiller: [b.profil] }); }); return [...M.values()]; }
function yazdir(s, t0, dosya) {
  const c = path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti')); fs.mkdirSync(c, { recursive: true }); fs.writeFileSync(path.join(c, dosya), JSON.stringify(s, null, 1));
  const g = {}; s.bulgu.forEach(b => (g[b.kural] = g[b.kural] || []).push(b)); Object.entries(g).sort((x, y) => x[1].length - y[1].length).forEach(([k, l]) => { console.log('\n## ' + k + ' (' + l.length + ')'); l.slice(0, +process.env.EN || 12).forEach(b => console.log('- ' + b.yer + ' [' + b.alan + '] ' + b.mesaj.replace(/\s+/g, ' ').slice(0, 230) + (b.secim ? '  <' + b.secim + '>' : '') + ' {' + b.profiller.length + ': ' + b.profiller[0] + '}')); });
  console.log('\n' + s.say.form + ' form, ' + (s.say.secenek ? s.say.secenek + ' durum, ' : '') + s.bulgu.length + ' bulgu, ' + Math.round((Date.now() - t0) / 1000) + ' sn');
}
Object.assign(module.exports, { yazdir, gezgin, topla, telefonAc, nabizla, enCok, sinifListesi });
if (require.main === module) (async () => {
  const R = require('./robot'), L = require('./profiller'), a = process.argv.slice(2), ids = a.filter(x => !x.startsWith('--')), fr = (a.find(x => x.startsWith('--form=')) || '').slice(7), t0 = Date.now(), t = await R.baslat();
  const s = await gezgin(t, R, { profiller: ids.length ? L.filter(o => ids.includes(o.id)) : L, sinir: +(a.find(x => x.startsWith('--sinir=')) || '').slice(8) || 0, formlar: fr ? fr.split(',') : null }); await t.close();
  yazdir(s, t0, 'gezgin.json');
})().catch(e => { console.error(e); process.exit(1); });
