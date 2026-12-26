// Gün: haftanın gününe göre tarih üreten formlarda her günü farklı başlangıç tarihleriyle dener.
// Her tarih seçilen güne denk gelmeli, ilki başlangıçtan sonraki ilk uygun gün olmalı, bitişi geçmemeli, resmî tatile düşmemeli.
// Kullanım: node gun.js
const { topla, telefonAc, nabizla } = require('./gezgin');
const FORM = [['dyk-plan', 'gunSaat', 'matematik-ortaokul'], ['iyep-ders-plan', 'gunler', 'sinif-3']];
const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
// Pazartesi, perşembe ve ara tatil haftası; sonuncusu tatil gününe denk gelen bir başlangıç
const BAS = ['2026-12-28', '2026-12-31', '2027-02-10', '2027-03-10'];
const TATIL = ['01.01', '23.04', '01.05', '19.05', '29.10'];
async function dene([id, alan, gun, bas]) {
  const G = __goz, yaz = (k, v) => { const e = document.querySelector('#f_' + k); if (!e) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  if (!location.hash.startsWith('#/form/' + id) || !document.querySelector('#f_' + alan)) { await G.git('#/form/' + id + '/yeni'); await G.ol(() => document.querySelector('#form')); await G.dur(); }
  // Gün ve başlangıç yazıldıktan sonra ekran da belge de yenilenmeli
  yaz(alan, gun + ' 09:00-10:20'); yaz('baslangic', bas); await G.dur();
  const al = k => (document.querySelector('#f_' + k) || {}).value || '', bitis = al('bitis'), imza = al('tarih'), b = await G.belge(); await G.dur();
  return { bitis, imza, metin: b ? b.m.filter(m => !/dönemi|tarihleri arasında/.test(m)).join('\n') : '' };
}
async function gun(tarayici, R) {
  const L = require('./profiller'), B = [], say = { form: 0, secenek: 0 };
  await Promise.all(FORM.map(async ([id, alan, pid]) => {
    const { p, ctx } = await telefonAc(tarayici, R, L.find(o => o.id === pid)); say.form++;
    for (const g of GUN) for (const bas of BAS) {
      say.secenek++; const { bitis, imza, metin } = await nabizla(p, p.evaluate(dene, [id, alan, g, bas])), ekle = (alt, m) => B.push({ kural: 'gun-tarih', yer: id, form: id, alan: '', mesaj: g + ', başlangıç ' + bas.split('-').reverse().join('.') + ': ' + m, iz: alt, profil: pid });
      // "29.12 Salı" ya da satır başındaki "29.12.2026"; yılı yazmayanlarda okul yılından bulunur
      const t = [...metin.matchAll(/(?:^|[\s(])(\d\d)\.(\d\d)(?:\.(\d{4})| (?=[A-ZÇŞ][a-zçğıöşü]+))/gm)].map(m => ({ y: m[0].trim().replace('(', ''), d: `${m[3] || (+m[2] > 8 ? 2026 : 2027)}-${m[2]}-${m[1]}` })).filter(x => x.d !== imza).filter((x, i, a) => x.d !== bas || a.filter(y => y.d === x.d).length > 1 || new Date(bas).getUTCDay() === GUN.indexOf(g));
      if (!t.length) { ekle('yok', 'Belgede tarih çıkmıyor'); continue; }
      const gunu = x => new Date(x.d).getUTCDay(), ilk = [...t].sort((a, b) => a.d < b.d ? -1 : 1)[0], fazla = t.find(x => gunu(x) !== GUN.indexOf(g));
      if (fazla) ekle('baska-gun', 'Yalnız ' + g + ' yazıldı ama ' + fazla.y + ' (' + GUN[gunu(fazla)] + ') de var');
      if (ilk.d < bas) ekle('once', 'İlk tarih başlangıçtan önce: ' + ilk.y);
      else if ((new Date(ilk.d) - new Date(bas)) / 864e5 > 14) ekle('gec', 'İlk tarih başlangıçtan iki haftadan fazla sonra: ' + ilk.y);
      const son = bitis && t.find(x => x.d > bitis); if (son) ekle('sonra', 'Bitiş tarihinden sonra ders var: ' + son.y);
      const tatil = t.find(x => TATIL.includes(x.d.slice(8) + '.' + x.d.slice(5, 7))); if (tatil) ekle('tatil', 'Resmî tatile ders yazılmış: ' + tatil.y);
    }
    await ctx.close();
  }));
  return { bulgu: topla(B), say };
}
module.exports = { gun };
if (require.main === module) (async () => { const R = require('./robot'), t0 = Date.now(), t = await R.baslat(), s = await gun(t, R); await t.close(); require('./gezgin').yazdir(s, t0, 'gun.json'); })().catch(e => { console.error(e); process.exit(1); });
