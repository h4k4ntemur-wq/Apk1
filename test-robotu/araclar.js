// Araç sayfaları (ders programı, çizelgeler, ek ders, sınav analizi…): her listenin her seçeneğini seçer, her düğmeye bir kez basar.
// Sorduğu sorular: hata verdi mi, bozuk yazı çıktı mı, düğme bir işe yaradı mı, listede gariplik var mı?
// Kullanım: node araclar.js [profil-id ...]
const { topla, telefonAc, nabizla, enCok } = require('./gezgin'), { listeYorumla } = require('./yorum');
const SAYFA = ['#/', '#/profil', '#/belgeler', '#/takvim', '#/gunler', '#/asistan', '#/siniflar', '#/program', '#/defter', '#/etkinlik', '#/sinav', '#/ekders', '#/rastgele', '#/gelisim', '#/gorev', '#/dosya', '#/gunluk-toplu', '#/tum-planlar', '#/cizelge/kontrol', '#/cizelge/puan', '#/cizelge/dil', '#/kazanim'];
const BOZUK = /\bundefined\b|\bNaN\b|\bnull\b|\[object |Invalid Date|\$\{|&(?:amp|lt|gt|quot|#\d+);/;
async function sayfaGez(p, R, h, B, hatalar) {
  const ekle = (kural, alan, mesaj, iz) => B.push({ kural, yer: h, form: h, alan, mesaj, iz: iz == null ? '' : iz });
  const ac = async () => { await p.evaluate(() => { location.hash = '#/'; }); await R.bekle(p, 20); await R.git(p, h); await p.evaluate(() => __goz.dur()); await R.bekle(p, 120); };
  const durum = () => p.evaluate(() => ({ h: location.hash, m: document.querySelector('#icerik').innerText + [...document.querySelectorAll('#icerik input,#icerik select,#icerik textarea')].map(x => x.type === 'checkbox' ? x.checked : x.value).join('|') + [...document.querySelector('#icerik').innerHTML].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7), d: document.body.className + [...document.body.children].map(e => e.id === 'icerik' ? '' : e.innerText + e.className).join('|'), i: (window.__ind || 0) + (window.__yazdir || 0) + (window.__kop || 0), o: document.activeElement && document.activeElement.id }));
  const bak = async nerede => { const t = await p.evaluate(() => document.querySelector('#icerik').innerText), b = BOZUK.exec(t); if (b) ekle('yazi-bozuk', nerede, 'Ekranda bozuk yazı: ' + t.slice(Math.max(0, b.index - 40), b.index + 40).replace(/\s+/g, ' ')); };
  await ac(); await bak('açılış');
  const S = await p.evaluate(() => [...document.querySelectorAll('#icerik select')].map((s, n) => ({ n, l: (s.closest('.alan') && s.closest('.alan').querySelector('label') || {}).textContent || s.getAttribute('aria-label') || s.id, se: [...s.options].map(o => ({ v: o.value, t: o.textContent.trim() })), i: s.selectedIndex })));
  for (const s of S) { listeYorumla(s.se, null, (k, m) => ekle(k, s.l, m, k));
    for (const o of s.se) { const n0 = hatalar.length, ok = await p.evaluate(async ([n, v]) => { const s = document.querySelectorAll('#icerik select')[n]; if (!s || ![...s.options].some(o => o.value === v)) return false; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); await __goz.bekle(60); return true; }, [s.n, o.v]); if (!ok) continue; await bak(s.l + ' = ' + o.t); if (hatalar.length > n0) ekle('js-hatasi', s.l + ' = ' + o.t, hatalar[n0], hatalar[n0]); if (await p.evaluate(() => location.hash) !== h) await ac(); } await ac(); }
  // Düğmeler: silme ve sıfırlama dışında her birine, her seferinde sayfa yeniden açılarak basılır
  const D = await p.evaluate(() => [...document.querySelectorAll('#icerik button,#icerik [role=button]')].map((b, n) => ({ n, t: (b.innerText || b.getAttribute('aria-label') || b.id || '').trim().replace(/\s+/g, ' ').slice(0, 40), c: b.className, g: b.offsetParent !== null && !b.disabled })).filter(b => b.g));
  const tur = {}; for (const d of D) { if (/\bsil\b|sıfırla|temizle|kaldır/i.test(d.t) || /tehlike/.test(d.c)) continue; const g = d.c + '|' + d.t.replace(/\d+/g, '#'); tur[d.c] = (tur[d.c] || 0) + 1; if (tur[d.c] > 14 || tur['g' + g]) continue; tur['g' + g] = 1;
    await ac(); const a = await durum(), n0 = hatalar.length, var_ = await p.evaluate(n => { const b = document.querySelectorAll('#icerik button,#icerik [role=button]')[n]; if (!b) return false; b.click(); return true; }, d.n); if (!var_) continue; await R.bekle(p, 160);
    let b = await durum(); if (JSON.stringify(a) === JSON.stringify(b)) { await R.bekle(p, 700); b = await durum(); } if (JSON.stringify(a) === JSON.stringify(b) && !/secili|aktif/.test(d.c)) ekle('dugme-etkisiz', d.t, 'Düğmeye basınca hiçbir şey olmuyor', d.t); await bak('“' + d.t + '” düğmesi'); if (hatalar.length > n0) ekle('js-hatasi', d.t, hatalar[n0], hatalar[n0]); }
}
// İndirme, kopyalama ve dosya seçme ekranda iz bırakmaz; sayılır ki düğme "etkisiz" sanılmasın
const SAY = () => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__ind = (window.__ind || 0) + 1; return c.call(this); }; document.addEventListener('copy', () => { window.__kop = (window.__kop || 0) + 1; }); const f = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { window.__ind = (window.__ind || 0) + 1; return f.call(this); }; };
async function araclar(tarayici, R, { profiller, isci = 4 }) {
  const bulgu = [], isler = profiller.flatMap(o => Array.from({ length: isci }, (_, d) => [o, d]));
  await Promise.all(Array.from({ length: isci }, async () => { let x; while ((x = isler.shift())) { const [o, d] = x; let { p, ctx, hatalar } = await telefonAc(tarayici, R, o, SAY);
    for (const h of SAYFA.filter((_, n) => n % isci === d)) { const B = []; try { await nabizla(p, sayfaGez(p, R, h, B, hatalar)); } catch (e) { B.push({ kural: 'takildi', yer: h, form: h, alan: '', mesaj: e.message.split('\n')[0], iz: '' }); await enCok(ctx.close(), 4000, '').catch(() => {}); ({ p, ctx, hatalar } = await telefonAc(tarayici, R, o, SAY)); } bulgu.push(...B.map(b => ({ ...b, profil: o.id }))); }
    await ctx.close(); } }));
  return { bulgu: topla(bulgu), say: { form: SAYFA.length * profiller.length } };
}
module.exports = { araclar };
if (require.main === module) (async () => { const R = require('./robot'), L = require('./profiller'), ids = process.argv.slice(2), t0 = Date.now(), t = await R.baslat(), s = await araclar(t, R, { profiller: L.filter(o => ids.length ? ids.includes(o.id) : o.id === 'turkce-ortaokul') }); await t.close(); require('./gezgin').yazdir(s, t0, 'araclar.json'); })().catch(e => { console.error(e); process.exit(1); });
