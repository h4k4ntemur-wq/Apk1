// Uygulamadaki bütün yıllık plan dosyalarını tarar: bozuk metin, boş hafta, aynı kalmış plan. Kullanım: node plan-tara.js
const fs = require('fs'), path = require('path');
module.exports = function tara(www = path.resolve(process.env.WWW || path.join(__dirname, '../app/src/main/assets/www'))) {
  const w = {}, yukle = f => new Function('window', fs.readFileSync(path.join(www, 'planlar', f), 'utf8'))(w); yukle('index.js');
  const S = [], gorulen = new Map();
  for (const [ders, siniflar] of Object.entries(w.MEB_PLAN_LISTE)) for (const [sn, id] of Object.entries(siniflar)) {
    const y = [], yaz = m => y.push(m); let P;
    try { yukle(id + '.js'); P = w.MEB_PLAN[id]; } catch (e) { S.push({ ders, sinif: sn, sorunlar: ['Dosya açılmıyor: ' + e.message] }); continue; }
    if (!Array.isArray(P)) { S.push({ ders, sinif: sn, sorunlar: ['Plan verisi yok'] }); continue; }
    const t = P.map(h => Object.values(h).join('\n')).join('\n');
    const say = (re) => (t.match(re) || []).length;
    let n = say(/VE SÜREÇ BİLEŞENLERİ/g); if (n && !/^Arapça$/.test(ders)) yaz(n + ' yerde cümleye tablo başlığı karışmış');
    n = say(/[A-ZÇĞİÖŞÜ]{2}i[A-ZÇĞİÖŞÜ]{2}/g); if (n) yaz(n + ' yerde harf bozuk: ' + t.match(/\S*[A-ZÇĞİÖŞÜ]{2}i[A-ZÇĞİÖŞÜ]{2}\S*/)[0]);
    n = say(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g); if (n) yaz(n + ' görünmeyen denetim karakteri, Word dosyası açılmaz');
    n = say(/[\uFFFD\uE000-\uF8FF]/g); if (n) yaz(n + ' okunmayan karakter');
    n = say(/[a-zçğıöşü]{2}[.;][a-zçğ]\)[A-ZÇĞİÖŞÜa-zçğıöşü]/g); if (n) yaz(n + ' yerde satırlar birbirine yapışmış');
    n = say(/^[a-zçğ]\)[ \t]*$/gm); if (n) yaz(n + ' yerde “a)” harfi cümlesinden kopmuş, tek başına satırda');
    const ders2 = P.filter(h => !h.tatil && !h.otp);
    const bos = ders2.filter(h => !(h.cikti || '').trim() && !(h.konu || '').trim() && !(h.tema || '').trim()).length; if (bos) yaz(bos + ' hafta tamamen boş');
    const cs = ders2.filter(h => !(h.cikti || '').trim()).length; if (cs > ders2.length / 3) yaz(ders2.length + ' haftanın ' + cs + '’inde öğrenme çıktısı yok');
    const oz = P.map(h => (h.tema || '') + (h.konu || '') + (h.cikti || '')).join('|'); if (gorulen.has(oz)) yaz('İçeriği ' + gorulen.get(oz) + ' planıyla birebir aynı'); else gorulen.set(oz, ders + ' ' + sn);
    S.push({ ders, sinif: sn, hafta: P.length, sorunlar: y });
  }
  return S;
};
if (require.main === module) { const S = module.exports(), k = S.filter(s => s.sorunlar.length); console.log(S.length + ' plan tarandı, ' + k.length + ' planda sorun var.\n'); k.forEach(s => console.log(s.ders + ' ' + s.sinif + ': ' + s.sorunlar.join('; '))); }
