// Çıkan belgeye müdür yardımcısı ya da müfettiş gözüyle bakan kontroller. Her biri [önem, açıklama] döndürür.
const RESMI_TATIL = { '29.10.2026': '29 Ekim', '01.01.2027': 'Yılbaşı', '23.04.2027': '23 Nisan', '19.05.2027': '19 Mayıs' };
const ARA = [['2026-11-16', '2026-11-20', '1. dönem ara tatili'], ['2027-01-25', '2027-02-05', 'yarıyıl tatili'], ['2027-03-08', '2027-03-12', '2. dönem ara tatili'], ['2027-05-16', '2027-05-19', 'Kurban Bayramı']];
const MESLEKI = [['2027-02-01', '2027-02-05']]; // öğrenciye tatil, öğretmene mesleki çalışma: zümre yapılabilir
const DONEM_AY = [[/Sene başı/, [8, 9]], [/2\. dönem başı/, [1, 2]], [/Sene sonu/, [6, 7]], [/^1\. dönem$/, [9, 10, 11]], [/^2\. dönem$/, [2, 3]], [/Ekim/, [10]], [/Kasım/, [11]], [/Şubat/, [2]], [/Nisan/, [4]], [/Haziran/, [6]]];
const DERS_SONU = '2027-06-30'; // haziran sonuna kadar mesleki çalışma sayılır
const kucuk = s => String(s).toLocaleLowerCase('tr-TR');
const sade = s => s.replace(/(\d+)\s*[\/-]\s*(?=\p{L}(?!\p{L}))/gu, '$1'); // 5/A ile 5A aynı şube
// MEB planının kendi metnindeki noktalı satırlar (ör. Abazaca 5: "Capa ……… cхыҵуеиT." alıştırması) doldurulmamış yer değildir
const NOKTALI = /\.{8,}|…{3,}/;
let mebNokta;
function mebNoktali(satir) {
  if (!mebNokta) { const fs = require('fs'), dir = require('path').join(__dirname, '../app/src/main/assets/www/planlar'), window = {}; mebNokta = new Set();
    fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js').forEach(f => new Function('window', fs.readFileSync(dir + '/' + f, 'utf8'))(window));
    Object.values(window.MEB_PLAN).flat().forEach(h => Object.values(h).forEach(v => String(v).split('\n').filter(l => NOKTALI.test(l)).forEach(l => mebNokta.add(l.trim())))); }
  return satir.split(' | ').filter(h => NOKTALI.test(h)).every(h => mebNokta.has(h.trim()));
}
module.exports = function denetle(o, i, b) {
  const S = [], t = b.metin, dus = kucuk(t), yaz = (onem, m) => S.push([onem, m]);
  if (/undefined|NaN|\[object|null\b/.test(t)) yaz('hata', 'Belgede program kalıntısı var: ' + t.match(/.{0,20}(undefined|NaN|\[object|null\b).{0,20}/)[0]);
  if (t.trim().length < 120) yaz('hata', 'Belge neredeyse boş');
  if (!dus.includes(kucuk(o.ad)) && !/^(gezi-izin)$/.test(i.s)) yaz('eksik', 'Öğretmenin adı belgede geçmiyor');
  if (!dus.includes(kucuk(o.okul))) yaz('eksik', 'Okulun adı belgede geçmiyor');
  if (/okul müdürü/i.test(t) && !dus.includes(kucuk(o.mudur))) yaz('eksik', 'Müdür imza yeri var ama adı yazmıyor');
  if (/Öğretmeni\s+Öğretmeni/i.test(t)) yaz('hata', '“Öğretmeni Öğretmeni” yazıyor');
  const c = i.cev || {};
  if (c.sinif instanceof RegExp) { if (!c.sinif.test(t)) yaz('hata', 'İstenen sınıf belgede yok: ' + c.sinif.source.match(/\d+(?=\()/)[0]); }
  else if (c.sinif && !sade(dus).includes(sade(kucuk(c.sinif)))) yaz('hata', 'İstenen sınıf (' + c.sinif + ') belgede yok');
  if (c.ders && !dus.includes(kucuk(c.ders))) yaz('hata', 'İstenen ders (' + c.ders + ') belgede yok');
  if (c.kulup && !dus.includes(kucuk(c.kulup))) yaz('hata', 'Kulüp adı belgede yok');
  // Hafta sonu ya da tatile düşen tarih
  const yil = [...new Set(t.match(/\b\d{2}\.\d{2}\.20\d{2}\b/g) || [])].filter(d => d.slice(6) >= '2026'); // eskiler doğum tarihi
  if (!i.plan) yil.forEach(d => { const [g, a, y] = d.split('.').map(Number), w = new Date(y, a - 1, g).getDay(); if (RESMI_TATIL[d]) yaz('hata', d + ' resmî tatil (' + RESMI_TATIL[d] + ')'); else if (!(i.s === 'zumre' && MESLEKI.some(r => d.split('.').reverse().join('-') >= r[0] && d.split('.').reverse().join('-') <= r[1])) && ARA.some(r => y + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) >= r[0] && y + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) <= r[1])) yaz('hata', d + ' okulların kapalı olduğu ' + ARA.find(r => y + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) >= r[0] && y + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) <= r[1])[2] + ' içinde'); else if ((w === 0 || w === 6) && i.s !== 'iyep-ders-plan') yaz('hata', d + ' hafta sonuna denk geliyor'); });
  // İYEP hafta sonu da yapılabilir, ama ders yılı bittikten sonra sürmemeli
  const gec = yil.map(d => d.split('.').reverse().join('-')).filter(d => d > DERS_SONU).sort().pop();
  if (gec) yaz('hata', 'Plan ders yılı bittikten sonra da sürüyor, son tarih ' + gec.split('-').reverse().join('.'));
  // Rapor, etkinlik yapılmadan onaya gitmemeli
  const et = /\nTarih \| (\d{2})\.(\d{2})\.(\d{4})/.exec(t), on = /UYGUNDUR\s+(\d{2})\.(\d{2})\.(\d{4})/.exec(t), gunu = m => m[3] + m[2] + m[1];
  if (et && on && /RAPORU/.test(t.slice(0, 300)) && gunu(on) < gunu(et)) yaz('tarih', 'Etkinlik yapılmadan “gerçekleştirildi” raporu çıkıyor');
  // Toplantı tarihi dönemine uyuyor mu? ("Sene başı" zümresi Aralık tarihli çıkmamalı)
  const tt = /Toplantı tarihi \| \d{2}\.(\d{2})\.(\d{4})/.exec(t), dn = c.donem && DONEM_AY.find(x => x[0].test(c.donem.source || c.donem));
  const gec2 = tt && tt[0].includes(o.tarih.slice(0, 10).split('-').reverse().join('.')) && dn && dn[1].every(a => (a + 3) % 12 < (+tt[1] + 3) % 12); // toplantısını geç yazan öğretmene bugünün tarihi gelir
  if (tt && dn && !gec2 && !dn[1].includes(+tt[1])) yaz('tarih', '“' + (c.donem.source || c.donem) + '” toplantısı ' + tt[0].split('| ')[1] + ' tarihli çıktı');
  if (/\d+\. Maddesinin/.test(t)) yaz('hata', 'Yazım: “' + t.match(/\d+\. Maddesinin/)[0] + '” (madde küçük harfle yazılmalı)');
  const boy = /\.{5,} (Amacıyla|Tarihinde|Yerine)/.exec(t); if (boy) yaz('hata', 'Cümle ortasında büyük harf: “' + boy[1] + '”');
  if (/(^|\n|\| )Ad Soyad(\n| \|)/.test(t)) yaz('hata', 'İmza yerinde “Ad Soyad” yazısı kalmış');
  if (o.kademe === 'Okul Öncesi' && /düzeyleri \| 5\. sınıf/i.test(t)) yaz('hata', '“5 yaş” yerine “5. sınıf” yazıyor');
  if (i.s === 'sok' && /Katılanlar \| [^,\n]*\n/.test(t)) yaz('eksik', 'ŞÖK’te şubenin diğer öğretmenleri yok, tek kişi görünüyor');
  if (i.s === 'zumre' && !o.zumre && /tüm zümre öğretmenlerinin/.test(t)) yaz('eksik', 'Tek kişilik zümrede “tüm zümre öğretmenleri hazır bulundu” yazıyor, idareciyle yapıldığı belirtilmiyor');
  // Kademeye uymayan ifadeler
  const uymaz = o.kademe === 'Okul Öncesi' ? /ortak sınav|yazılı sınav|proje ödev|performans görev|başarı ortalama|destekleme ve yetiştirme|ders notu|sınav kaygısı|ders çalışma yöntem/i
    : o.kademe === 'İlkokul' ? /ortak sınav|LGS|YKS|destekleme ve yetiştirme kurs|sınav kaygısı/i : /Lise/.test(o.kademe) || (o.kademe === 'İmam Hatip' && !o.iho) ? /LGS|ilkokul/i : /YKS|üniversite tercih/i;
  const u = t.match(new RegExp('.{0,30}(' + uymaz.source + ').{0,30}', 'i')); if (u) yaz('hata', 'Kademeye uymayan ifade: “' + u[0].trim() + '”');
  // Doldurulmamış yerler: uygulama önizlemede “boş kalan alan” uyarısı verdiyse öğretmen biliyor demektir
  const nokta = t.split('\n').filter(l => NOKTALI.test(l) && !(i.plan && mebNoktali(l))).map(l => l.trim().slice(0, 60));
  if (i.s === 'yazili-sinav') { if (nokta.length > 4 && !b.bosUyari) yaz('eksik', 'Soru yazılmadan sınav kâğıdı boş sorularla iniyor, uyarı çıkmıyor'); }
  else if (nokta.length && !b.bosUyari) yaz('bos', nokta.length + ' yerde noktalı boşluk kaldı: ' + nokta.slice(0, 3).join(' / '));
  if (b.tasan.length) yaz('gorunum', b.tasan.length + ' hücrede yazı taşıyor: ' + b.tasan.slice(0, 3).join(', '));
  if (i.s === 'birlesik-gunluk' && !new RegExp('Gruplar \\| .*' + o.siniflar.split(',').map(x => parseInt(x)).join('\\. sınıf.*') + '\\. sınıf').test(t)) yaz('hata', 'Öğretmenin okuttuğu iki sınıf yerine başka sınıf öneriliyor');
  if (i.s === 'gunluk-plan') { const n = (t.match(/^[A-ZÇĞİÖŞÜ]{1,6}\.[A-ZÇĞİÖŞÜ\d.]*\d+\.? /gm) || []).length; if (n > 8) yaz('uzun', 'Tek ders saatlik günlük plana haftanın bütün çıktıları (' + n + ' öğrenme çıktısı) dökülüyor'); if (!/Tema \/ ünite \| \S/.test(t)) yaz('hata', 'Günlük planda tema boş'); }
  if (i.s === 'yillik-plan') {
    const bz = (t.match(/VE SÜREÇ BİLEŞENLERİ/g) || []).length; if (bz) yaz('hata', 'Plan metninde ' + bz + ' yerde cümle arasına tablo başlığı karışmış');
    const hf = b.satirlar.filter(r => /hafta/.test(r[1] || '') && /\d/.test(r[1]));
    const bos = hf.filter(r => r.slice(3, 6).every(x => !x)).length;
    if (!hf.length) yaz('hata', 'Yıllık planda hafta yok'); else if (bos) yaz('hata', 'Yıllık planda ' + bos + ' hafta boş');
    const yarim = (t.match(/^.*[A-ZÇĞİÖŞÜ]\.\d.*…$/gm) || []).length; if (yarim) yaz('hata', 'Öğrenme çıktısı cümlenin ortasında kesiliyor (' + yarim + ' satır)');
    const cg = t.match(/(?:^|\| )([^|\n]{8,})\n\1(?=\n|$)/m); if (cg) yaz('hata', 'Planda aynı satır aynı kutuda iki kez yazılıyor: ' + cg[1]);
    if (bos > hf.length / 2) yaz('hata', 'MEB planı gelmedi, boş tema tablosu geldi');
  }
  return S;
};
