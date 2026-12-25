// Sınıf listesi taraması: her formdaki ve ekrandaki sınıf listelerinde şube (5A) ile sınıf düzeyi (7. sınıf) karışıyor mu?
// Form içinde her kademe düğmesi de denenir. Kullanım: node sinif-liste.js [profil-id ...]
const R = require('./robot'), profiller = require('./profiller');
const EKRAN = ['#/defter', '#/gunluk-toplu', '#/etkinlik', '#/sinav', '#/rastgele', '#/cizelge/kontrol', '#/cizelge/puan', '#/cizelge/dil', '#/gorev', '#/gelisim', '#/program', '#/ekders', '#/siniflar'];
async function tara({ adresler }) {
  const bekle = ms => new Promise(r => setTimeout(r, ms)), duz = s => String(s || '').replace(/\s+/g, ' ').replace(/ \(\d+\)$/, '').trim(), S = []; let liste = 0;
  const bak = (yer, durum) => { for (const s of document.querySelectorAll('#icerik select')) { if (!s.offsetHeight) continue; const o = [...s.options].map(x => duz(x.textContent)), sube = o.filter(x => /^\d+ ?[\/-]? ?[A-ZÇĞİÖŞÜ]$/.test(x) || /^\d+ Yaş [A-Z]$/.test(x)), duzey = o.filter(x => /^\d+\. sınıf$/i.test(x)); if (sube.length || duzey.length) liste++; if (sube.length && duzey.length) S.push({ yer, durum, alan: duz(((s.closest('.alan') || s.parentElement).querySelector('label') || {}).textContent), o: o.filter(x => x !== '✎ Listede yok, kendim yazacağım').join(', ') }); } };
  for (const a of adresler) { location.hash = '#/'; await bekle(20); location.hash = a.h; await bekle(a.f ? 220 : 450); bak(a.ad, 'ilk açılış');
    for (const k of [...document.querySelectorAll('[data-dk]')].map(b => b.dataset.dk)) { const b = document.querySelector('[data-dk="' + k + '"]'); if (!b) continue; b.click(); await bekle(80); const s = document.querySelector('select[data-hedef=f_ders]'); if (!s) continue; for (const d of [...s.options].map(x => x.value).filter(v => v && v !== '__baska').slice(0, 2)) { s.value = d; s.dispatchEvent(new Event('change', { bubbles: true })); await bekle(120); bak(a.ad, k + ', ' + d); } } }
  return { S, liste };
}
module.exports = async (t, o) => { const { p, ctx } = await R.ac(t, o.tarih); try { await R.profilDoldur(p, o);
  const f = await p.evaluate(() => Sablonlar.liste.filter(s => Sablonlar.yardimci.sablonUygun(s, JSON.parse(localStorage.oe_profil || '{}'))).map(s => ({ h: '#/form/' + s.id + '/yeni', ad: s.ad, f: 1 })));
  return await p.evaluate(tara, { adresler: [...f, ...EKRAN.map(h => ({ h, ad: 'Ekran ' + h }))] }); } finally { await ctx.close(); } };
if (require.main === module) (async () => { const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['turkce-ortaokul', 'aday-ogretmen', 'sinif-2', 'matematik-lise', 'okul-oncesi', 'ingilizce-ilk-orta'], t = await R.baslat(), M = new Map(), t0 = Date.now(); let n = 0;
  await Promise.all(ids.map(async id => { const r = await module.exports(t, profiller.find(x => x.id === id)); n += r.liste; r.S.forEach(x => { const k = x.yer + ' / ' + x.alan; if (!M.has(k)) M.set(k, { ornek: x, kim: new Set(), durum: new Set() }); M.get(k).kim.add(id); M.get(k).durum.add(x.durum.split(',')[0]); }); })); await t.close();
  for (const [k, v] of M) console.log('✗ ' + k + ' → ' + v.ornek.o + ' (' + [...v.durum].join(', ') + ') [' + [...v.kim].join(', ') + ']'); console.log(n + ' sınıf listesine bakıldı, ' + M.size + ' yerde şube ile düzey karışık, ' + Math.round((Date.now() - t0) / 1000) + ' sn'); process.exitCode = M.size ? 1 : 0; })();
