// Göz turu: bir öğretmenin telefonundan bütün ekranları gezer, her ekranın görüntüsünü alır, açılır listelerin içini de görüntüye yazar.
// Her ekranda bir insanın ilk bakışta fark edeceği kusurları arar. Görüntüler cikti/goz/<profil>/ altına, dörder beşer bir arada tabaka-NN.jpg olur; tabakalara insan (ya da Claude) bakar.
// Kullanım: node goz.js [profil-id ...]   (boşsa turkce-ortaokul)
const fs = require('fs'), path = require('path'), R = require('./robot'), profiller = require('./profiller');
const FORMLAR = () => { const w = path.resolve(process.env.WWW || path.join(__dirname, '../app/src/main/assets/www')); return [...new Set(fs.readdirSync(w).filter(f => /^(sablonlar\d*|okuloncesi|gunun-etkinlikleri)\.js$/.test(f)).flatMap(f => [...fs.readFileSync(path.join(w, f), 'utf8').matchAll(/id: '([a-z0-9-]+)', kat:/g)].map(m => m[1])))]; };

// Sayfanın içinde çalışır: gözle görülen kusurlar
function kusurlar() {
  const y = [], gor = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }, kisa = s => String(s).replace(/\s+/g, ' ').trim().slice(0, 60);
  const kok = [...document.querySelectorAll('#ust, #icerik')], hepsi = kok.flatMap(k => [...k.querySelectorAll('*')]).filter(gor), metin = kok.map(k => k.innerText).join('\n');
  if (document.documentElement.scrollWidth - innerWidth > 2) y.push('Ekran yana taşıyor');
  const bozuk = metin.match(/\bundefined\b|\bNaN\b|\[object |Invalid Date|\bnull\b|\$\{|<\/?[a-z]+>|&[a-z]+;/); if (bozuk) y.push('Ekranda anlamsız yazı: ' + bozuk[0]);
  const secenek = [...document.querySelectorAll('#icerik option')].map(x => x.textContent).join('\n'), ek = (metin + '\n' + secenek).match(/[^\s]*[a-zçğıöşü]['’][A-ZÇĞİÖŞÜ][^\s]*/); if (ek) y.push('Kesme işaretinden sonraki ek büyük harfle yazılmış: ' + ek[0]);
  const anaokul = metin.match(/Okul Öncesi \d+\. sınıf/); if (anaokul) y.push('Yaş grubu sınıf düzeyi gibi yazılmış: ' + anaokul[0]);
  if (metin.replace(/\s/g, '').length < 25) y.push('Ekran neredeyse boş');
  for (const s of document.querySelectorAll('#icerik select')) { if (!gor(s)) continue; const ad = kisa((s.closest('.alan') || s.parentElement).querySelector('label')?.textContent || s.id), o = [...s.options].map(x => x.textContent.trim());
    const cift = o.filter((x, i) => x && o.indexOf(x) !== i); if (cift.length) y.push('“' + ad + '” listesinde aynı seçenek iki kez: ' + kisa(cift[0]));
    const duzey = o.filter(x => /^\d+\. sınıf$/.test(x) && o.some(z => /^\d+ ?[\/-]? ?[A-ZÇĞİÖŞÜ]$/.test(z) && parseInt(z) === parseInt(x))); if (duzey.length) y.push('“' + ad + '” listesinde aynı sınıf hem şube hem düzey olarak var: ' + o.slice(0, 6).join(', '));
    if (!o.length) y.push('“' + ad + '” listesi boş'); }
  for (const e of hepsi) { const s = getComputedStyle(e); if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) y.push('Yazı “…” ile kesiliyor: ' + kisa(e.textContent)); }
  for (const e of hepsi.filter(e => e.matches('button, a[href], select, input:not([type=checkbox]):not([type=radio]), textarea'))) { const r = e.getBoundingClientRect(); if ((r.height < 30 || r.width < 24) && !e.closest('p, label')) y.push('Parmakla basmak zor (' + Math.round(r.width) + '×' + Math.round(r.height) + '): ' + kisa(e.textContent || e.id || e.tagName));
    if (e.matches('button, a') && !kisa(e.textContent) && !e.getAttribute('aria-label') && !e.title) y.push('Adı olmayan düğme: ' + kisa(e.outerHTML)); }
  const sayi = {}; [...document.querySelectorAll('#icerik button, #icerik a')].filter(gor).forEach(e => { const k = kisa(e.innerText) + '|' + (e.getAttribute('href') || ''); if (k.length > 6 && e.getAttribute('href')) sayi[k] = (sayi[k] || 0) + 1; }); for (const k in sayi) if (sayi[k] > 1) y.push('Aynı bağlantı ' + sayi[k] + ' kez: ' + k.split('|')[0]);
  // Sütun başlığı kelimenin ortasından bölünmüş ya da ekranda görünmüyor
  const olc = document.createElement('canvas').getContext('2d');
  for (const h of [...document.querySelectorAll('#icerik th')].filter(gor)) { const s = getComputedStyle(h), ic = h.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); olc.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; const uzun = kisa(h.innerText).split(/[\s\/-]/).find(k => olc.measureText(k).width > ic + 1.5); if (uzun) y.push('Tablo başlığı kelimenin ortasından bölünüyor: ' + uzun); }
  for (const t of document.querySelectorAll('#icerik table')) { if (t.closest('.sayfa, #sayfa') || !gor(t)) continue; const k = t.parentElement.getBoundingClientRect().right, g = [...t.rows[0].cells].filter(c => c.getBoundingClientRect().right > Math.min(k, innerWidth) + 2).map(c => kisa(c.innerText || (c.querySelector('input') || {}).value)).filter(Boolean); if (g.length) y.push('Tablonun sağdaki sütunları ekranda görünmüyor: ' + g.join(', ')); }
  // Belgede ezilmiş boş satır, yanlış sırada onay yazısı
  const alcak = [...document.querySelectorAll('#sayfa tr')].filter(r => !r.innerText.trim() && r.offsetHeight > 0 && r.offsetHeight < 12); if (alcak.length) y.push('Belgede elle doldurulamayacak kadar dar ' + alcak.length + ' boş satır var');
  const sayfa = (document.querySelector('#sayfa') || {}).innerText || ''; if (/\d{2}\.\d{2}\.\d{4}\s*\n\s*UYGUNDUR\s*\n\s*Okul Müdürü/.test(sayfa)) y.push('Onay bölümünde sıra karışık: ad, tarih, UYGUNDUR, unvan');
  // Tek satırlık kutuda sonu görünmeyen yazı; öbürlerinden farklı yazı tipi; seçili yazı "listede yok" ama değer dolu
  for (const e of hepsi.filter(e => e.matches('input') && e.value && /^(text|)$/.test(e.type) && e.scrollWidth > e.clientWidth + 2)) y.push('Kutuya sığmıyor, sonu görünmüyor: ' + kisa(e.value));
  const tip = {}; [...document.querySelectorAll('#ust button, #icerik button, #icerik a, #icerik input, #icerik select')].filter(e => gor(e) && !e.closest('#sayfa')).forEach(e => { const f = getComputedStyle(e).fontFamily; (tip[f] = tip[f] || []).push(kisa(e.textContent || e.value || e.id)); }); const tl = Object.entries(tip).sort((a, b) => b[1].length - a[1].length).slice(1); if (tl.length) y.push('Yazı tipi öbürlerinden farklı: ' + tl.map(x => x[1][0]).join(', '));
  for (const s of document.querySelectorAll('#icerik select.serbest-sec')) { const i = document.getElementById(s.dataset.hedef), o = [...s.options].map(x => x.textContent.trim()); if (gor(s) && s.value === '__baska' && i && i.value && i.value.split(/, ?/).every(x => o.includes(x))) y.push('“' + kisa(i.value) + '” listede olduğu hâlde “Listede yok, kendim yazacağım” seçili görünüyor'); }
  for (const l of document.querySelectorAll('#icerik .alan')) { const b = kisa(l.querySelector('label')?.textContent), t = l.querySelectorAll('textarea').length === 1 && l.querySelector('textarea'); if (t && gor(t) && !t.value && /MEB plan|otomatik/i.test(l.querySelector('label').textContent)) y.push('Kendiliğinden dolması gereken alan boş: ' + b); }
  if (/\(0\)/.test([...document.querySelectorAll('#icerik select')].map(s => (s.selectedOptions[0] || {}).textContent).join()) && !document.querySelector('#icerik a[href^="#/sinif"]')) y.push('Seçili sınıfta öğrenci yok; öğrenci eklemeye götüren bir bağlantı da yok');
  const lab = [...document.querySelectorAll('#icerik .alan > label')].filter(gor).map(e => kisa(e.textContent)); lab.filter((x, i) => x && lab.indexOf(x) !== i).forEach(x => y.push('Aynı alan adı iki kez: ' + x));
  return [...new Set(y)];
}
// Listeler telefonda ancak dokununca açılır; görüntüde de okunsun diye seçenekler altına yazılır
function listeleriAc() { for (const s of document.querySelectorAll('#icerik select')) { if (!s.getBoundingClientRect().width) continue; const d = document.createElement('div'), o = [...s.options].map(x => x.textContent.trim()); d.style.cssText = 'border:2px dashed #d33;background:#fff6e5;color:#222;font:12px/1.35 sans-serif;padding:4px 6px;margin:2px 0;white-space:normal'; d.textContent = o.length + ' seçenek: ' + o.slice(0, 14).join(' | ') + (o.length > 14 ? ' | …' : ''); s.insertAdjacentElement('afterend', d); } }

module.exports = async function goz(tarayici, o, cikti, hazirla) {
  const k = path.join(cikti, 'goz', o.id); fs.rmSync(k, { recursive: true, force: true }); fs.mkdirSync(k, { recursive: true });
  const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih), S = []; await R.profilDoldur(p, o); await R.bekle(p, 3500); if (hazirla) await hazirla(p);
  const cek = async ad => { await p.evaluate(() => document.activeElement && document.activeElement.blur()); const adres = await p.evaluate(() => location.hash), sorun = await p.evaluate(kusurlar), n = String(S.length + 1).padStart(3, '0'); await p.evaluate(listeleriAc);
    const boy = Math.min(2600, await p.evaluate(() => document.documentElement.scrollHeight)); await p.screenshot({ path: path.join(k, n + '.jpg'), type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: 0, width: 390, height: Math.max(844, boy) } });
    S.push({ n, ad, adres, baslik: await p.evaluate(() => (document.querySelector('#ust h1') || {}).innerText || ''), sorun, boy }); };
  // Öğretmenin dokunarak ulaşabildiği ekranlar gezilir. HEPSI=1: menüde görünmeyen formlar da açılır
  const kuyruk = ['#/', '#/profil', '#/asistan', '#/belgeler', ...(process.env.HEPSI ? FORMLAR() : []).map(f => f.startsWith('#') ? f : '#/form/' + f + '/yeni')], gorulen = new Set(kuyruk), tur = {};
  const kalip = h => h.split('/').slice(0, 2).join('/');
  for (let i = 0; i < kuyruk.length && S.length < 300; i++) { const h = kuyruk[i];
    try { await R.git(p, h); await R.bekle(p, 350); await cek(h);
      // Yeni bulunan ekranlar: aynı türden en çok dört örnek
      for (const b of await p.$$eval('#icerik a[href^="#/"], nav a[href^="#/"]', l => l.map(a => a.getAttribute('href')))) { if (gorulen.has(b) || /^#\/form\/[^/]+\/(?!yeni)/.test(b) || /^#\/form\/[^/]+\/yeni/.test(b) && gorulen.has(b.split('/').slice(0, 4).join('/'))) continue; const t = kalip(b), f = b.split('/').length > 4 ? b.split('/').slice(0, 4).join('/') + '/*' : ''; if (f && (tur[f] = (tur[f] || 0) + 1) > 3) continue; if ((tur[t] = (tur[t] || 0) + 1) > ({ '#/form': 90, '#/grup': 20, '#/bolum': 9, '#/cizelge': 9 }[t] || 4)) continue; gorulen.add(b); kuyruk.push(b); }
      if (/^#\/form\/[^/]+\/yeni/.test(h) && await p.locator('#onizleBtn').count()) { await R.git(p, h); await R.bekle(p, 250); await p.click('#onizleBtn'); await R.onizlemeBekle(p); await cek(h + ' önizleme'); }
    } catch (e) { S.push({ n: '', ad: h, adres: h, baslik: '', sorun: ['Robot takıldı: ' + e.message.split('\n')[0]], boy: 0 }); } }
  // Tabakalar: yan yana beş ekran
  const t = await ctx.newPage(), v = S.filter(s => s.n); await t.setViewportSize({ width: 1960, height: 900 });
  const tabaka = []; for (let i = 0; i < v.length;) { let g = v.slice(i, i + 5); i += g.length; tabaka.push(g); }
  for (const [i, g] of tabaka.entries()) { await t.setContent('<body style="margin:0;display:flex;gap:2px;background:#444;align-items:flex-start">' + g.map(s => '<div style="width:390px"><div style="font:bold 15px sans-serif;background:#ffd;padding:3px;height:36px;overflow:hidden">' + s.n + ' ' + decodeURIComponent(s.ad) + '</div><img src="data:image/jpeg;base64,' + fs.readFileSync(path.join(k, s.n + '.jpg')).toString('base64') + '" style="width:390px"></div>').join('') + '</body>'); await t.screenshot({ path: path.join(k, 'tabaka-' + String(i + 1).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 72, fullPage: true }); }
  await ctx.close(); if (hatalar.length) S.push({ n: '', ad: 'hata kaydı', adres: '', baslik: '', sorun: [...new Set(hatalar)].slice(0, 5), boy: 0 });
  fs.writeFileSync(path.join(k, 'sonuc.json'), JSON.stringify(S, null, 1)); return { klasor: k, ekranlar: S, tabaka: tabaka.length };
};
if (require.main === module) (async () => { const t = await R.baslat(), sec = process.argv.slice(2), ids = sec.length ? sec : ['turkce-ortaokul'];
  await Promise.all(ids.map(async id => { const o = profiller.find(x => x.id === id), t0 = Date.now(), r = await module.exports(t, { ...o, ...(process.env.SINIFLAR ? { siniflar: process.env.SINIFLAR } : {}) }, path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti')));
    console.log('## ' + o.baslik + ': ' + r.ekranlar.length + ' ekran, ' + r.tabaka + ' tabaka, ' + Math.round((Date.now() - t0) / 1000) + ' sn'); r.ekranlar.filter(s => s.sorun.length).forEach(s => console.log(s.n + ' ' + s.ad + ' → ' + s.sorun.join('; '))); }));
  await t.close(); })();
