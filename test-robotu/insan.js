// İnsan gibi deneyen üç robotu birlikte çalıştırır ve bulguları teste çevirir (calistir.js "gezgin" grubu).
const { gezgin } = require('./gezgin'), { davranis } = require('./davranis'), { araclar } = require('./araclar'), profiller = require('./profiller'), bilinen = require('./bilinen');
const AD = { gezgin: 'Her formda her seçenek denendi', davranis: 'Vazgeçen, acele eden, yarıda bırakan öğretmen yazdığını kaybetmiyor', araclar: 'Araç sayfalarında her liste ve düğme çalışıyor' };
const bul = b => bilinen.find(k => k.kural === b.kural && (!k.yer || k.yer === b.yer) && (!k.re || k.re.test(b.alan + ' ' + b.mesaj)));
module.exports = async function insan(tarayici, R, { tam } = {}) {
  const sec = ids => profiller.filter(o => ids.includes(o.id)), S = [];
  // Yayın öncesi: birbirine en az benzeyen dört öğretmen, uzun listelerden örnek. Tam tur: node gezgin.js
  const isler = { gezgin: () => gezgin(tarayici, R, { profiller: tam ? profiller : sec(['turkce-ortaokul', 'sinif-3', 'matematik-lise', 'okul-oncesi']), sinir: tam ? 0 : 5 }), davranis: () => davranis(tarayici, R, { profiller: sec(['turkce-ortaokul']) }), araclar: () => araclar(tarayici, R, { profiller: sec(['turkce-ortaokul']) }) };
  for (const [k, f] of Object.entries(isler)) { const { bulgu, say } = await f(), yeni = bulgu.filter(b => !bul(b)), bek = bulgu.filter(b => (bul(b) || {}).tur === 'bekleyen');
    S.push({ ad: AD[k] + ' (' + say.form + (k === 'araclar' ? ' sayfa' : ' form') + (say.secenek ? ', ' + say.secenek + ' deneme' : '') + ')' + (bek.length ? ', düzeltilmeyi bekleyen ' + bek.length + ' bilinen hata var' : ''), gecti: !yeni.length, ayrinti: yeni.length + ' bulgu: ' + yeni.slice(0, 15).map(b => b.form + (b.alan ? ' [' + b.alan.slice(0, 40) + ']' : '') + ' ' + b.mesaj.replace(/\s+/g, ' ').slice(0, 160)).join(' • ') }); }
  return S;
};
if (require.main === module) require('./robot').tekBasina(module.exports);
