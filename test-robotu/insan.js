// İnsan gibi deneyen yedi robotu birlikte çalıştırır ve bulguları teste çevirir (calistir.js "gezgin" grubu).
const { gezgin } = require('./gezgin'), { davranis } = require('./davranis'), { araclar } = require('./araclar'), { yol } = require('./yol'), { gun } = require('./gun'), { kisi } = require('./kisi'), { icerik } = require('./icerik'), profiller = require('./profiller'), bilinen = require('./bilinen');
const AD = { gezgin: 'Her formda her seçenek denendi', davranis: 'Vazgeçen, acele eden, yarıda bırakan öğretmen yazdığını kaybetmiyor', araclar: 'Araç sayfalarında her liste ve düğme çalışıyor', yol: 'Önizleyip dönünce ya da kayıtlı belgede değişiklik yapınca içerik yenileniyor', gun: 'Seçilen gün ve başlangıç tarihi bütün tarihlere yansıyor', kisi: 'Öğretmenin kendi adı ve zümresi her evrakta bir kez yazıyor', icerik: 'Her evrakın içeriği ve tarihi başlığındaki döneme uyuyor' };
const bul = b => bilinen.find(k => k.kural === b.kural && (!k.yer || k.yer === b.yer) && (!k.re || k.re.test(b.alan + ' ' + b.mesaj)));
module.exports = async function insan(tarayici, R, { tam } = {}) {
  const sec = ids => profiller.filter(o => ids.includes(o.id)), S = [];
  // Yayın öncesi: birbirine en az benzeyen dört öğretmen, uzun listelerden örnek. Tam tur: node gezgin.js
  const isler = { gezgin: () => gezgin(tarayici, R, { profiller: tam ? profiller : sec(['turkce-ortaokul', 'sinif-3', 'matematik-lise', 'okul-oncesi']), sinir: tam ? 0 : 5 }), davranis: () => davranis(tarayici, R, { profiller: sec(['turkce-ortaokul']) }), araclar: () => araclar(tarayici, R, { profiller: sec(['turkce-ortaokul']) }),
    yol: () => yol(tarayici, R, { profiller: sec(['matematik-ortaokul']) }), gun: () => gun(tarayici, R), kisi: () => kisi(tarayici, R), icerik: () => icerik(tarayici, R) };
  // Hafif işler ikişer ikişer birlikte çalışır; gezgin bütün işlemciyi kullandığı için tek başınadır
  const sonuc = {}; for (const g of [['gezgin'], ['davranis', 'araclar'], ['yol', 'gun'], ['kisi', 'icerik']]) await Promise.all(g.map(async k => { sonuc[k] = await isler[k](); }));
  for (const k of Object.keys(isler)) { const { bulgu, say } = sonuc[k], yeni = bulgu.filter(b => !bul(b)), bek = bulgu.filter(b => (bul(b) || {}).tur === 'bekleyen');
    S.push({ ad: AD[k] + ' (' + say.form + (k === 'araclar' ? ' sayfa' : ' form') + (say.secenek ? ', ' + say.secenek + ' deneme' : '') + ')' + (bek.length ? ', düzeltilmeyi bekleyen ' + bek.length + ' bilinen hata var' : ''), gecti: !yeni.length, ayrinti: yeni.length + ' bulgu: ' + yeni.slice(0, 15).map(b => b.form + (b.alan ? ' [' + b.alan.slice(0, 40) + ']' : '') + ' ' + b.mesaj.replace(/\s+/g, ' ').slice(0, 160)).join(' • ') }); }
  return S;
};
if (require.main === module) require('./robot').tekBasina(module.exports);
