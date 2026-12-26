// İçerik: her evrakı toplantı, dönem, ay ve rapor türü seçeneklerinin hepsiyle yeni açar ve başlıkla içeriği karşılaştırır.
// Başlık "yıl sonu" diyorsa içerik yıl sonunu anlatmalı, tarih o döneme düşmeli; iki ayrı toplantının içeriği aynı olmamalı.
// Kulüp evraklarında kulüp değişince yapılan çalışmalar da değişmeli.
// Kullanım: node icerik.js
const { topla, telefonAc, nabizla } = require('./gezgin');
const AYLAR = ['eylül', 'ekim', 'kasım', 'aralık', 'ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran'];
const kucuk = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
const ayAralik = i => { const n = (i + 8) % 12 + 1, y = n >= 9 ? 2026 : 2027, a = y + '-' + String(n).padStart(2, '0'); return [a + '-01', a + '-31']; };
// Başlığın söylediği dönem: tarih aralığı ve o dönemde yazılmaması gereken sözler
const DONEM = [
  [/yıl sonu|sene sonu|ders yılı sonu/, ['2027-05-15', '2027-07-05'], /ikinci dönem çalışma takvimi|ikinci dönemde (yapılacak|uygulanacak)|velilerle tanışıldı|yönetim kurulu belirlendi/],
  [/2\. dönem başı/, ['2027-01-20', '2027-03-05'], /geçen eğitim-öğretim yılı|yıl sonu başarı durumu/],
  [/1\. dönem sonu/, ['2026-12-01', '2027-02-05'], /yıl boyunca yapılan|gelecek yıl için öneriler/],
  [/sene başı/, ['2026-08-20', '2026-10-31'], /birinci dönem(de)? (başarı|ulaşılamayan)/],
  [/2\. dönem/, ['2027-01-25', '2027-07-05'], /tanışma|velilerle tanışıldı|birinci dönem hedefleri/],
  [/1\. dönem/, ['2026-09-01', '2027-02-05'], /birinci dönem başarı durumu(nun)? (genel|analiz|değerlendir)|ikinci dönem hedefleri paylaşıldı/]
];
// Belgeler: [seçenek etiketi, ad, satırlar]. Bulguları döndürür.
function denetle(id, belgeler) {
  const B = [], gor = new Set(), once = {};
  const ekle = (kural, sec, mesaj) => { if (!gor.has(kural + sec)) { gor.add(kural + sec); B.push({ kural, yer: id, form: id, alan: sec, mesaj, iz: kural + sec }); } };
  for (const [sec, , m] of belgeler) {
    if (!Array.isArray(m) || !m.length) continue;
    const i = m.findIndex(x => /EĞİTİM-ÖĞRETİM YILI/.test(x)), bas = kucuk(i >= 0 ? m.slice(i, i + 3).join('\n').split('\n').slice(2, 3).join(' ') : m[0]), govde = kucuk(m.join('\n').replace(/^[\s\S]*?ÖĞRETİM YILI[^\n]*\n[^\n]*\n[^\n]*/, ''));
    const kel = bas.split(/[^a-zçğıöşü]+/).filter(Boolean), kok = w => w.replace(/(ı|i|u|ü|lar|ler|ları|leri)$/, '');
    for (let j = 1; j < kel.length; j++) if (kel[j].length > 3 && kok(kel[j]) === kok(kel[j - 1]) && !/rehber/.test(kel[j + 1] || '')) ekle('icerik-baslik-tekrar', sec, 'başlıkta aynı kelime üst üste: "' + bas + '"');
    const ay = (bas.match(new RegExp('(' + AYLAR.join('|') + ')\\s+ayı')) || [])[1];
    const o = govde.match(/.{0,40}\(ör\. .{0,40}/); if (o) ekle('icerik-ornek', '', 'belgede öğretmenin doldurması için yazılmış örnek duruyor: "' + o[0] + '"');
    const d = ay ? [null, ayAralik(AYLAR.indexOf(ay)), null] : DONEM.find(x => x[0].test(bas));
    if (d) {
      const t = [...m.join('\n').matchAll(/(\d{2})\.(\d{2})\.(20\d{2})/g)].map(x => x[3] + '-' + x[2] + '-' + x[1]);
      if (t.length && !t.some(x => x >= d[1][0] && x <= d[1][1])) ekle('icerik-tarih', sec, '"' + bas + '" belgesinin tarihi bu döneme uymuyor: ' + t.slice(0, 2).join(', '));
      const y = d[2] && govde.match(d[2]); if (y) ekle('icerik-yanlis-donem', sec, '"' + bas + '" belgesinde başka dönemin içeriği var: "' + y[0] + '"');
    }
    // Aynı alanın iki dönemi: başlık değişip içerik (tarihler dışında) aynı kalmışsa seçenek yalnız başlığı değiştiriyor demektir
    if (d && /=/.test(sec)) { const g = govde.replace(/[\d.\/:]+/g, ''), k = sec.split(' = ')[0] + g; if (g.length > 300 && once[k] && once[k] !== bas && !/yaş|kapsam/i.test(sec)) ekle('icerik-ayni', sec, '"' + bas + '" ile "' + once[k] + '" belgelerinin içeriği aynı'); once[k] = once[k] || bas; }
  }
  // Kulüp değişince yalnız kulübün adı değil, yapılan çalışmalar da değişmeli
  const kl = {}; for (const [sec, , m] of belgeler) { const x = sec.match(/^KULÜP (.+)$/); if (!x || id === 'kulup-liste') continue; const g = kucuk(m.join('\n')).split(kucuk(x[1])).join('#').replace(/[\d.]+/g, ''); if (kl[g]) ekle('icerik-kulup-ayni', x[1], kl[g] + ' ile ' + x[1] + ' belgelerinde kulübün adından başka fark yok'); kl[g] = x[1]; }
  return B;
}
// Formu her dönem/toplantı/ay seçeneğiyle baştan açar; seçenek yoksa yalnız ilk halini okur
async function oku(f) {
  const g = __goz, o = [], yeni = async () => { localStorage.removeItem('oe_taslak'); await g.git('#/'); await g.git('#/form/' + f + '/yeni'); const v = await g.ol(() => document.querySelector('#form')); await g.dur(); return v; };
  if (!await yeni()) return o; let b = await g.belge(); if (!b) return o; o.push(['ilk hali', b.ad, b.m]); await yeni();
  for (const s of g.secimler()) { if (!/^(donem|tur|ay|sinav|kapsam)$/.test(s.k)) continue;
    for (const c of s.se) { if (!c.v || /^__/.test(c.v)) continue; await yeni(); if (!g.sec(s.k, s.n, c.v)) continue; await g.dur(); b = await g.belge(); if (b) o.push([s.l + ' = ' + c.t, b.ad, b.m]); } }
  const k = g.secimler().find(s => s.k === 'kulup'); if (k) for (const ad of ['Yeşilay Kulübü', 'Satranç Kulübü', 'Kütüphanecilik Kulübü']) { const c = k.se.find(c => c.t === ad); if (!c) continue; await yeni(); if (!g.sec(k.k, k.n, c.v)) continue; await g.dur(); b = await g.belge(); if (b) o.push(['KULÜP ' + ad, b.ad, b.m]); }
  return o;
}
async function icerik(tarayici, R, { profiller } = {}) {
  const T = require('./profiller'), P = profiller || T.filter(o => ['bilisim-ortaokul', 'matematik-lise', 'sinif-3', 'okul-oncesi'].includes(o.id)), B = [], say = { form: 0, secenek: 0 };
  const q = P.slice(); await Promise.all([0, 1].map(async () => { let o; while ((o = q.shift())) {
    const { p, ctx } = await telefonAc(tarayici, R, o), S = await p.evaluate(() => (Sablonlar.hepsi || Sablonlar.liste || Object.values(Sablonlar).find(Array.isArray)).filter(s => Sablonlar.yardimci.sablonUygun(s, App.oku('oe_profil', {}))).map(s => s.id));
    for (const id of S) { const D = await nabizla(p, p.evaluate(oku, id)); if (!D.length) continue; say.form++; say.secenek += D.length; for (const b of denetle(id, D)) B.push(Object.assign(b, { profil: o.id })); }
    await ctx.close(); } }));
  return { bulgu: topla(B), say };
}
module.exports = { icerik, denetle };
if (require.main === module) (async () => { const R = require('./robot'), t0 = Date.now(), t = await R.baslat(), s = await icerik(t, R); await t.close(); require('./gezgin').yazdir(s, t0, 'icerik.json'); })().catch(e => { console.error(e); process.exit(1); });
