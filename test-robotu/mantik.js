// Mantık testi: formdaki alanların sırası ve birbirine bağlılığı doğru mu?
// "Önce sınıf, sonra öğrenci", "sınıfı değiştirince öğrenci listesi de değişsin", "bitiş başlangıçtan önce olamaz" gibi sorular sorar.
// Kullanım: node mantik.js [profil-id ...]
const R = require('./robot'), profiller = require('./profiller');
const VARSAYILAN = ['turkce-ortaokul', 'sinif-2', 'matematik-lise', 'okul-oncesi'];

// Sayfanın içinde çalışır: bir formu açar, alanları sırayla okur, seçimleri değiştirip ne olduğuna bakar
async function formaBak({ id, A, B }) {
  const bekle = ms => new Promise(r => setTimeout(r, ms)), y = [], duz = s => String(s || '').replace(/\s+/g, ' ').trim();
  const ac = async () => { location.hash = '#/'; await bekle(25); location.hash = '#/form/' + id + '/yeni'; for (let i = 0; i < 80 && !document.querySelector('#form'); i++) await bekle(25); await bekle(120); };
  await ac(); if (!document.querySelector('#form')) return ['Form açılmadı'];
  const S = Sablonlar.bul(id), kutu = k => document.querySelector('#form .alan[data-k="' + k + '"]'), acik = k => { const e = kutu(k); return e && !e.hidden && e.offsetHeight > 0 ? e : null; };
  const ad = k => '“' + duz((kutu(k).querySelector('label') || {}).textContent).replace(/\s*\(.*/, '') + '”';
  const sira = () => [...document.querySelectorAll('#form .alan')].filter(e => !e.hidden && e.offsetHeight > 0).map(e => e.dataset.k), yer = k => sira().indexOf(k);
  const secici = k => { const e = kutu(k); return e && e.querySelector('select:not(.listeden-ekle)'); };
  const secenek = s => [...s.options].filter(o => o.value && o.value !== '__baska').map(o => o.value);
  const sec = async (k, v) => { const s = secici(k); if (!s || !secenek(s).includes(v)) return false; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); await bekle(60); return true; };
  const deger = k => { const e = document.getElementById('f_' + k); return e && 'value' in e ? e.value : ''; };
  const yaz = async (k, v) => { const e = document.getElementById('f_' + k); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); await bekle(40); };

  // 1. Sıra: bir alan başka bir alana bakıyorsa ondan sonra gelmeli
  if (acik('ogrenci') && acik('sinif') && yer('ogrenci') < yer('sinif')) y.push('Öğrenci sınıftan önce soruluyor');
  if (acik('ogrenci') && acik('sinif') && secici('ogrenci') && !secici('sinif')) y.push('Sınıf listeden seçilmiyor, elle yazılıyor');
  for (const a of S.alanlar) for (const b of a.bagli || []) if (b !== a.k && !(a.k === 'ogrenci' && b === 'sinif') && acik(a.k) && acik(b) && yer(a.k) < yer(b)) y.push(ad(a.k) + ' alanı ' + ad(b) + ' alanına göre doluyor ama ondan önce soruluyor');
  // Birden çok sınıf istenen kutu ya çok satırlı ya seçenekli olmalı ya da nasıl ayrılacağını söylemeli
  for (const e of document.querySelectorAll('#form .alan')) { const l = duz((e.querySelector('label') || {}).textContent), i = e.querySelector('input[type=text]:not([hidden])'); if (e.offsetHeight > 0 && i && /sınıflar|şubeler/i.test(l) && !/\(ör\./.test(l) && !e.querySelector('select, button') && !/virgül|satır/i.test(e.innerText + ' ' + i.placeholder)) y.push('“' + l + '” kutusunda alt satıra geçilemiyor, nasıl ayrılacağı da yazmıyor'); }
  const sinifYap = async v => { if (secici('sinif')) return sec('sinif', v); await yaz('sinif', v); return true; };
  // 2. Öğrenci listesi yalnız seçili sınıfın öğrencileri
  const listeler = () => [...document.querySelectorAll('#form select')].filter(s => s.offsetHeight > 0 && [...s.options].some(o => /^(\d+ )?(Birinci|İkinci) /.test(duz(o.textContent))));
  const karisik = baska => listeler().filter(s => [...s.options].some(o => duz(o.textContent).includes(baska)));
  const sinifSec = !!acik('sinif') && S.alanlar.find(x => x.k === 'sinif').tip === 'sinif' && (!secici('sinif') || [A, B].every(x => secenek(secici('sinif')).includes(x.ad)));
  if (sinifSec) {
    for (const [s, o] of [[A, B], [B, A]]) { await sinifYap( s.ad); if (karisik(o.kok).length) { y.push('Sınıf ' + s.ad + ' seçiliyken listede ' + o.ad + ' öğrencileri de çıkıyor'); break; } }
    // 3. Öğrenci seçildikten sonra sınıf değişirse eski öğrenci kalmamalı
    await ac(); await sinifYap( A.ad);
    if (secici('ogrenci') && await sec('ogrenci', A.kok + ' Bir')) { if (deger('sinif') !== A.ad) y.push('Öğrenci seçilince sınıf değişiyor');
      await sinifYap( B.ad); if (deger('ogrenci') === A.kok + ' Bir') y.push('Sınıf ' + B.ad + ' yapılınca ' + A.ad + ' öğrencisi seçili kalıyor');
      if (deger('sinif') !== B.ad) y.push('Öğrenci seçiliyken sınıf değiştirilemiyor'); }
    // 4. Sınıf düzeyi değişince öğrenme çıktıları da değişmeli
    if (S.planli) { await ac(); const kod = n => [...document.querySelectorAll('#form textarea, #form .madde input')].map(e => e.value).join('\n').split(/\s/).filter(x => new RegExp('^([A-ZÇĞİÖŞÜ]+\\.)*' + n + '\\.\\d+(\\.\\d+)*\\.?$').test(x) && /[A-Z]|\.\d+\.\d+/.test(x)).length, na = parseInt(A.ad), nb = parseInt(B.ad);
      if (na !== nb) { await sinifYap( A.ad); await bekle(700); const once = kod(na); await sinifYap( B.ad); await bekle(900); if (once && kod(na) > 2 && !kod(nb)) y.push('Sınıf ' + B.ad + ' yapılınca ' + na + '. sınıfın öğrenme çıktıları kalıyor'); } } }
  // 5. Başka kademeden ders seçilince sınıf seçenekleri ve içerik o kademeye geçmeli
  await ac(); const KAD = { 'İlkokul': [1, 4], 'Ortaokul': [5, 8], 'Lise': [9, 12] }, dugme = () => [...document.querySelectorAll('#form .alan[data-k="ders"] button')].filter(b => KAD[duz(b.innerText).replace(/^✓ ?/, '')]);
  if (dugme().length && acik('sinif')) { if (S.planli && !secici('sinif') && !kutu('sinif').querySelector('button, input[type=checkbox]')) y.push('Sınıf / şube seçenek olarak çıkmıyor, elle yazılıyor');
    const kendi = parseInt(A.ad), kod = () => [...document.querySelectorAll('#form textarea, #form .madde input')].filter(e => e.offsetHeight > 0).map(e => e.value).join('\n');
    for (const k of Object.keys(KAD)) { const [en, son] = KAD[k], ic = n => n >= en && n <= son; if (ic(kendi)) continue; const b = dugme().find(x => duz(x.innerText).includes(k)); if (!b) continue; b.click(); await bekle(150);
      const s = secici('ders'), l = s ? secenek(s) : [], ders = l.find(x => x === 'Matematik') || l.find(x => /Türk/.test(x)) || l[0]; if (!ders) { y.push(k + ' seçilince ders listesi boş'); continue; } await sec('ders', ders); await bekle(900);
      const ss = secici('sinif'), dz = x => /yaş/i.test(x) ? [0] : (String(x).match(/\d+/g) || []).map(Number), v = dz(deger('sinif')), sl = ss ? secenek(ss).filter(x => dz(x).length) : [];
      if (v.some(n => !ic(n))) y.push('Ders ' + k + ' ' + ders + ' yapılınca sınıf “' + deger('sinif') + '” olarak kalıyor'); else if (sl.length && !sl.some(x => dz(x).every(ic))) y.push('Ders ' + k + ' ' + ders + ' yapılınca sınıf seçeneklerinde ' + k.toLocaleLowerCase('tr') + ' sınıfı yok');
      const kodlar = [...kod().matchAll(/(?:^|\s)[A-ZÇĞİÖŞÜ]{1,5}\.(?:[A-ZÇĞİÖŞÜ]\.)?(\d+)\.\d/g)].map(m => +m[1]); if (S.planli && kodlar.length > 2 && kodlar.every(n => !ic(n))) y.push('Ders ' + k + ' ' + ders + ' yapılınca içerik ' + kodlar[0] + '. sınıfta kalıyor');
      const cb = S.alanlar.find(x => /cikti/i.test(x.k) && x.bagli && acik(x.k) && document.getElementById('f_' + x.k)); if (cb && !v.some(n => !ic(n)) && !deger(cb.k).trim() && !await oncekiHaftaDolu(cb.k)) y.push('Ders ' + k + ' ' + ders + ' yapılınca öğrenme çıktıları boş geliyor');
      if (S.planli && ss && sl.filter(x => dz(x).every(ic)).length > 1) { const u = sl.filter(x => dz(x).every(ic)), once = kod(); await sec('sinif', u[u.length - 1] === deger('sinif') ? u[0] : u[u.length - 1]); await bekle(900); if (/[A-ZÇĞİÖŞÜ\d]\.\d+\.\d/.test(once) && kod() === once) y.push('Ders ' + k + ' iken sınıf değişince içerik değişmiyor'); } } }
  await ac();
  // 18-22 Ocak ve 21-25 Haziran 2027 okul temelli planlama haftaları: o haftaların öğrenme çıktısı yok. Çıktının geldiğine bir önceki haftada bakılır
  async function oncekiHaftaDolu(k) {
    const g = S.alanlar.find(x => /^(tarih|gunu)$/.test(x.k) && acik(x.k) && (document.getElementById('f_' + x.k) || {}).type === 'date'), t = g && deger(g.k);
    const onceki = [['2027-01-18', '2027-01-22', '2027-01-13'], ['2027-06-21', '2027-06-25', '2027-06-16']].find(h => t && t >= h[0] && t <= h[1]);
    if (!onceki) return false;
    await yaz(g.k, onceki[2]); await bekle(900); const dolu = !!deger(k).trim(); await yaz(g.k, t); await bekle(900); return dolu;
  }
  // 6. Bitiş başlangıçtan önce olamaz
  const T = k => { const e = document.getElementById('f_' + k); return e && acik(k) ? e.type : ''; };
  for (const a of S.alanlar) { if (!/^(bitis|son)/i.test(a.k) && !/bitiş/i.test(a.l || '')) continue; const t = T(a.k); if (t !== 'date' && t !== 'time') continue;
    const b = S.alanlar.find(x => x !== a && T(x.k) === t && (/^bas/i.test(x.k) || /başla/i.test(x.l || ''))); if (!b) continue;
    if (yer(a.k) < yer(b.k)) y.push('Bitiş başlangıçtan önce soruluyor');
    await yaz(b.k, t === 'date' ? '2027-03-10' : '14:00'); await yaz(a.k, t === 'date' ? '2027-03-03' : '09:00'); await bekle(150);
    const form = document.querySelector('#icerik').innerText; document.querySelector('#onizleBtn').click(); await bekle(700); const son = document.querySelector('#icerik').innerText + ' ' + (document.querySelector('#bildirim, .bildirim') || {}).innerText;
    if (!/önce|geçersiz|ters|sonra olmalı|hatalı/i.test((form + son).replace(/önce (kademeyi|sınıf)[^.]*\./gi, '').split('\n').filter(x => /tarih|saat|bitiş|başla/i.test(x)).join('\n'))) y.push(ad2(a) + ' ' + ad2(b) + ' alanından önce olduğu hâlde uyarı yok'); }
  return [...new Set(y)];
  function ad2(x) { return '“' + x.l + '”'; }
}

module.exports = async function mantik(tarayici, o) {
  const S = [], KOL = 3, sureli = (is, ms) => Promise.race([is, new Promise((_, r) => setTimeout(() => r(new Error('DONDU')), ms))]);
  const hepsi = (o.siniflar || '5/A, 6/A').split(/,\s*/), a = hepsi[0], b = hepsi.find(x => parseInt(x) !== parseInt(a)) || a.replace(/.$/, h => h === 'C' ? 'D' : 'C');
  const hazirla = async () => { const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih);
    await R.profilDoldur(p, { ...o, siniflar: [a, b].join(', ') });
    for (const [s, kok] of [[a, 'Birinci'], [b, 'İkinci']]) { await R.git(p, '#/siniflar'); const v = p.locator('#icerik a.satir', { hasText: s }); if (await v.count()) await v.first().click(); else { await p.fill('#yeniSinif', s); await p.click('#sinifEkle'); } await p.waitForSelector('#sOgr'); await p.fill('#sOgr', '101 ' + kok + ' Bir\n102 ' + kok + ' İki'); await p.click('#sKaydet'); await R.bekle(p, 80); }
    const adlar = await p.evaluate(() => Sablonlar.yardimci.kayitliSiniflar().filter(x => x.ogrenciler.length).map(x => ({ ad: x.ad, ilk: x.ogrenciler[0].ad })));
    const A = { ad: adlar.find(x => /^Bir/.test(x.ilk)).ad, kok: 'Birinci' }, B = { ad: adlar.find(x => /^İki/.test(x.ilk)).ad, kok: 'İkinci' };
    return { p, ctx, hatalar, A, B }; };
  const ilk = await hazirla(), formlar = await ilk.p.evaluate(() => Sablonlar.liste.filter(s => !Sablonlar.yardimci.sablonUygun || Sablonlar.yardimci.sablonUygun(s, JSON.parse(localStorage.oe_profil || '{}'))).map(s => ({ id: s.id, ad: s.ad })));
  const hata = []; let n = 0;
  await Promise.all([...Array(KOL).keys()].map(async i => { let e = i ? await hazirla() : ilk;
    while (n < formlar.length) { const f = formlar[n++];
      try { S.push({ ...f, sorun: await sureli(e.p.evaluate(formaBak, { id: f.id, A: e.A, B: e.B }), 15000) }); }
      catch (h) { S.push({ ...f, sorun: [h.message === 'DONDU' ? 'Sınıf ve öğrenci değiştirilirken sayfa donuyor, 15 saniye cevap vermiyor' : 'Robot takıldı: ' + h.message.split('\n')[0]] }); hata.push(...e.hatalar); if (h.message === 'DONDU') e.p.close().catch(() => {}); e = await hazirla(); } }
    hata.push(...e.hatalar); await sureli(e.ctx.close(), 5000).catch(() => {}); }));
  if (hata.length) S.push({ id: '', ad: 'hata kaydı', sorun: [...new Set(hata)].slice(0, 5) });
  return S;
};
if (require.main === module) (async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : VARSAYILAN, t = await R.baslat(), t0 = Date.now(), H = new Map(); let n = 0;
  const sonuc = await Promise.all(ids.map(async id => [id, await module.exports(t, profiller.find(x => x.id === id))])); await Promise.race([t.close(), new Promise(r => setTimeout(r, 3000))]);
  for (const [id, S] of sonuc) for (const f of S) { n++; for (const s of f.sorun) { const k = f.ad + ' → ' + s.replace(/\b\d+\/?[A-ZÇ]\b/g, '…').replace(/\b\d+\. sınıf/g, '… sınıf'); if (!H.has(k)) H.set(k, { ornek: f.ad + ' → ' + s, kim: new Set() }); H.get(k).kim.add(id); } }
  [...H.values()].forEach(h => console.log('✗ ' + h.ornek + ' [' + [...h.kim].join(', ') + ']'));
  console.log(n + ' form denendi, ' + H.size + ' mantık hatası, ' + Math.round((Date.now() - t0) / 1000) + ' sn'); process.exit(H.size ? 1 : 0); })();
