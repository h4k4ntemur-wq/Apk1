// Plan dosyalarındaki PDF'ten kalma metin bozukluklarını temizler. Kullanım: node tools/plan_temizle.js
// - cümleye karışmış tablo başlığı ("... VE SÜREÇ BİLEŞENLERİ")
// - büyük harfli kelimede küçük "i" (TRAFiKTE → TRAFİKTE)
// - okunmayan / yön işaretleri (U+FFFD, özel kullanım alanı, U+202A-202E) ve çift yazılmış Arapça harekeler
// - tek başına satırda kalan "a)" harfinin sonraki satırla birleştirilmesi
// - okul temelli planlama / sosyal etkinlik haftalarına PDF'teki birleşik hücreden taşınan önceki haftanın tema ve çıktıları
//   (MEB çerçeve planında bu haftaların tema dışındaki sütunları boştur)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../app/src/main/assets/www/planlar');
const BUYUK = 'A-ZÇĞİÖŞÜÂÎÛ';
function temizle(s) {
  if (typeof s !== 'string') return s;
  let t = s;
  t = t.normalize('NFC').replace(/[ \t]*(ÖĞRENME ÇIKTILARI )?VE SÜREÇ BİLEŞENLERİ(?![A-Za-zÇĞİÖŞÜçğıöşü])/g, '');
  for (let i = 0; i < 3; i++) t = t.replace(new RegExp('([' + BUYUK + ']{2,})i(?=[' + BUYUK + '])', 'g'), '$1İ').replace(new RegExp('(?<=[' + BUYUK + '])i([' + BUYUK + ']{2,})', 'g'), 'İ$1');
  t = t.replace(/[\uFFFD\uE000-\uF8FF\u202A-\u202E\u200E\u200F]/g, '');
  t = t.replace(/([\u064B-\u0652])\1+/g, '$1');
  t = t.replace(/(^|\n)([a-zçğışöü]\))[ \t]*\n(?=\S)/g, '$1$2 ');
  t = t.replace(/\n[a-zçğışöü]\)[ \t]*$/, '').replace(/^[a-zçğışöü]\)[ \t]*$/, '');
  t = t.replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n');
  return t;
}
// Etkinlik haftasının adı: Türkçe, İngilizce ve Almanca planlarda farklı yazılır (MEB dosyasındaki gibi)
const ETK_AD = /^(OKUL TEMELL[İIi] PLANLAMA|SOSYAL ETK[İI]NL[İI]K|SCHOOL[- ]?BASED PLANNING|SOCIAL ACTIVIT(?:I)?ES|SOZIALE AKTIVIT[ÄA]T(?:EN)?)\*?(\s*\([^)]*\))?$/i;
function etkinlikHaftasi(h) {
  const ilk = String(h.tema || '').split('\n')[0].trim(), sa = String(h.saat || '').trim();
  const saatAd = ETK_AD.test(sa) && !/^\d/.test(sa), temaAd = ETK_AD.test(ilk);
  if (!saatAd && !temaAd) return h;
  const o = {};
  for (const k of Object.keys(h)) if (['ay', 'hafta', 'saat', 'gun', 'tatil'].includes(k)) o[k] = h[k];
  // Ad saat sütunundaysa dar sütunda kelime bölünmesin diye temaya alınır
  const ad = x => x.replace(/\s*\([^)]*\)\s*$/, '').replace(/\*$/, '').trim();
  if (saatAd) o.saat = '';
  o.tema = [saatAd ? ad(sa) : '', temaAd ? ad(ilk) : ''].filter((x, i, a) => x && a.indexOf(x) === i).join('\n'); o.otp = true;
  return o;
}
let n = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js')) {
  const p = path.join(dir, f), src = fs.readFileSync(p, 'utf8');
  const m = /^window\.MEB_PLAN=window\.MEB_PLAN\|\|\{\};window\.MEB_PLAN\[("[^"]+")\]=(.*);?\s*$/s.exec(src);
  if (!m) { console.log('biçim farklı: ' + f); continue; }
  const veri = JSON.parse(m[2].replace(/;\s*$/, ''));
  const yeni = veri.map(h => { const o = {}; for (const k of Object.keys(h)) o[k] = temizle(h[k]); return etkinlikHaftasi(o); });
  const out = 'window.MEB_PLAN=window.MEB_PLAN||{};window.MEB_PLAN[' + m[1] + ']=' + JSON.stringify(yeni) + ';';
  if (out !== src.trim() && out !== src) { fs.writeFileSync(p, out); n++; }
}
console.log(n + ' plan dosyası güncellendi');
