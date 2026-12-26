// Kişi: profildeki zümre ve şube öğretmenleri listesini gerçek öğretmenlerin yazdığı gibi (kendini unutan, küçük harfle yazan,
// kendini de ekleyen) doldurur. Listedekilerin çıktığı her evrakta öğretmenin kendi adı da olmalı, hiç kimse iki kez yazılmamalı.
// Kullanım: node kisi.js
const { topla, telefonAc, nabizla } = require('./gezgin');
const BASKA = 'Hamdi Sarı', BEN = 'Ali Salih', YENI = 'Veli Can'; // YENI: profile sonradan eklenen öğretmen
const YAZIM = [['kendini yazmayan', BASKA + '- bilişim teknolojileri ve yazılım'], ['kendini de yazan', BEN + ' - Bilişim Teknolojileri Öğretmeni\n' + BASKA + ' - Bilişim Teknolojileri Öğretmeni\n' + YENI + ' - Bilişim Teknolojileri Öğretmeni'], ['kendini ikinci sıraya küçük harfle yazan', BASKA + ' - Bilişim Teknolojileri Öğretmeni\nali salih'], ['listeyi boş bırakan', '']];
const FORM = ['zumre', 'okul-temelli', 'yillik-plan', 'sok'];
async function dene([alan, liste, formlar]) {
  const G = __goz; await G.git('#/profil'); await G.ol(() => document.querySelector('#p_' + alan));
  const e = document.querySelector('#p_' + alan); e.value = liste; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#pKaydet').click(); await G.dur();
  const S = (Sablonlar.hepsi || Sablonlar.liste || Object.values(Sablonlar).find(Array.isArray)).map(s => s.id), out = [];
  for (const id of formlar || S) { if (!S.includes(id)) continue; localStorage.removeItem('oe_taslak'); await G.git('#/'); await G.git('#/form/' + id + '/yeni'); if (!await G.ol(() => document.querySelector('#form'))) continue; await G.dur(); const b = await G.belge(); if (b) out.push([id, b.m]); }
  return out;
}
async function kisi(tarayici, R) {
  const o = require('./profiller').find(x => x.id === 'bilisim-ortaokul'), B = [], say = { form: 0, secenek: 0 }, k = s => s.toLocaleLowerCase('tr-TR');
  await Promise.all(['zumre', 'subeOgretmenleri'].map(async alan => {
    const { p, ctx } = await telefonAc(tarayici, R, o);
    // İlk yazımda bütün evraklar açılır; ad başka bir evrakta da çıkarsa sonraki yazımlarda o da denenir
    let formlar = null; const kac = {};
    for (const [ad, liste] of YAZIM) {
      const S = await nabizla(p, p.evaluate(dene, [alan, liste, formlar])); if (!formlar) { say.form += S.length; formlar = [...new Set([...FORM, ...S.filter(([, m]) => k(m.join('\n')).includes(k(BASKA))).map(x => x[0])])]; }
      for (const [id, m] of S) { say.secenek++; const t = k(m.join('\n')), ekle = (iz, mesaj) => B.push({ kural: iz, yer: id, form: id, alan: '', mesaj: 'Profilde ' + (alan === 'zumre' ? 'zümre' : 'şube') + ' öğretmenleri listesine ' + ad + ' öğretmende ' + mesaj, iz: alan + iz, profil: o.id });
        const baska = liste && t.includes(k(BASKA)); if ((baska || !liste && FORM.includes(id)) && !t.includes(k(BEN))) ekle('kisi-eksik', 'kendi adı evrakta hiç yok');
        // Evrak bir kez hazırlandıktan sonra profile eklenen kişi yeni evrakta görünmeli
        if (baska && liste.includes(YENI) && !t.includes(k(YENI))) ekle('kisi-profil-eski', 'profile sonradan eklenen kişi yeni evrakta çıkmıyor');
        // Rehber öğretmen ŞÖK'e kendiliğinden eklenir; kendini listeye de yazınca adı çoğalmamalı
        const n = t.split(k(BEN)).length - 1; if (alan === 'subeOgretmenleri' && baska) { if (kac[id] == null) kac[id] = n; else if (n > kac[id]) ekle('kisi-tekrar', 'kendi adı evrakta fazladan yazıyor (' + kac[id] + ' yerine ' + n + ' kez)'); }
        // İmza bölümünde ya da katılanlar satırında aynı kişi iki kez geçmemeli
        for (const x of m) for (const kim of [BEN, BASKA]) { if (k(x).split(k(kim)).length > 2) { ekle('kisi-tekrar', kim + ' iki kez yazıyor: ' + x.replace(/\s+/g, ' ').slice(0, 110)); break; } } }
    }
    await ctx.close();
  }));
  return { bulgu: topla(B), say };
}
module.exports = { kisi };
if (require.main === module) (async () => { const R = require('./robot'), t0 = Date.now(), t = await R.baslat(), s = await kisi(t, R); await t.close(); require('./gezgin').yazdir(s, t0, 'kisi.json'); })().catch(e => { console.error(e); process.exit(1); });
