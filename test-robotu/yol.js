// Yol: aynı değişikliği farklı yollardan sonra yapar. Yeni formda dersi değiştirince ne oluyorsa, önizleyip dönünce
// ya da Belgelerim'den açınca da aynısı olmalı. Öğretmen elle bir şey yazdıysa ya içerik yenilenmeli ya da ekranda sorulmalı.
// Kullanım: node yol.js [profil-id ...] [--form=a,b]
const { topla, telefonAc, nabizla, enCok } = require('./gezgin');
// ---- Sayfanın içinde çalışır ----
async function formYol(id) {
  const G = __goz, bul = [], bekleForm = async () => { await G.ol(() => document.querySelector('#form')); await G.dur(); };
  const temizle = () => { localStorage.removeItem('oe_taslak'); };
  const yeni = async () => { await G.git('#/'); temizle(); await G.git('#/form/' + id + '/yeni'); await bekleForm(); };
  const onizle = async () => { document.querySelector('#onizleBtn').click(); await G.ol(() => document.querySelector('#sayfa')); await G.dur(); };
  const elle = () => { const e = document.querySelector('#form .madde textarea') || document.querySelector('#form .alan[data-k]:not([hidden]) textarea'); if (!e) return false; e.value += ' Öğretmenin notu'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return e.closest('.alan').dataset.k; };
  const yollar = {
    'önizleyip geri tuşuyla dönünce': async () => { await onizle(); document.querySelector('#ustSol').click(); await bekleForm(); },
    'önizleyip Düzenle ile dönünce': async () => { await onizle(); document.querySelector('#duzenleBtn').click(); await bekleForm(); },
    'Belgelerim’den açınca': async () => { document.querySelector('#kaydetBtn').click(); await G.dur(); const b = JSON.parse(localStorage.oe_belgeler)[0].id; await G.git('#/belgeler'); temizle(); await G.git('#/form/' + id + '/' + b); await bekleForm(); },
    'yarıda bırakıp geri gelince': async () => { document.querySelector('#form').dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 500)); await G.git('#/'); await G.git('#/form/' + id); await bekleForm(); }
  };
  const hal = () => Object.fromEntries(G.alanlar().map(a => [a.k, { l: a.l, d: a.v + '\n' + a.madde }]));
  const kisa = s => s.trim().replace(/\s+/g, ' ').slice(0, 45);
  await yeni(); if (!document.querySelector('#onizleBtn')) return bul;
  // Hangi liste başka alanları değiştiriyor? Yalnız onlar bütün yollardan denenir
  for (const s of G.secimler()) {
    const ilk = s.se[s.i] && s.se[s.i].v, o = s.se.find(x => x.v && x.v !== ilk && !/^__/.test(x.v)); if (!o) continue;
    await yeni(); const once = hal(); if (!G.sec(s.k, s.n, o.v)) continue; await G.dur(); const olmali = hal();
    const bagli = Object.keys(olmali).filter(k => k !== s.k && once[k] && once[k].d !== olmali[k].d); if (!bagli.length) continue;
    for (const [ad, git] of Object.entries(yollar)) {
      await yeni(); await git(); const bas = hal(); if (!G.sec(s.k, s.n, o.v)) continue; await G.dur(); const son = hal();
      const eski = bagli.filter(k => bas[k] && son[k] && son[k].d === bas[k].d && son[k].d !== olmali[k].d);
      if (eski.length) bul.push({ kural: 'yol-eski-kaliyor', alan: s.l, mesaj: ad + ' "' + o.t + '" seçilince eski bilgi kalıyor: ' + eski.map(k => olmali[k].l + ' (' + kisa(son[k].d) + ')').slice(0, 2).join('; '), iz: ad });
    }
    // Elle ekleme yapan öğretmenin yazısı sessizce silinmemeli, eski dersin içeriği de sessizce kalmamalı
    await yeni(); const k = elle(); if (k && bagli.includes(k)) { const a = hal()[k].d, ekran = document.querySelector('#app,main,body').innerText.length && [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.offsetParent).map(e => e.textContent.trim()); G.sec(s.k, s.n, o.v); await G.dur();
      const yazi = [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.offsetParent).map(e => e.textContent.trim()).filter(x => x && !ekran.includes(x)).join(' '), b = hal()[k];
      if (!/yenile|değişti|güncelle|elle|silin/i.test(yazi)) bul.push({ kural: b.d === a ? 'yol-sessiz-eski' : 'yol-sessiz-silme', alan: s.l, mesaj: 'elle ekleme yapıp "' + o.t + '" seçince ' + (b.d === a ? 'eski içerik uyarısız kalıyor: ' : 'yazılan uyarısız siliniyor: ') + b.l, iz: b.l }); }
  }
  return bul;
}
async function yol(tarayici, R, { profiller, isci = 4, formlar } = {}) {
  const B = [], say = { form: 0 };
  const isler = profiller.flatMap(o => Array.from({ length: isci }, (_, n) => [o, n]));
  await Promise.all(Array.from({ length: isci }, async () => { let x; while ((x = isler.shift())) { const [o, n] = x; let s = await telefonAc(tarayici, R, o);
    const ids = (await s.p.evaluate(() => (Sablonlar.hepsi || Sablonlar.liste || Object.values(Sablonlar).find(Array.isArray)).map(f => f.id))).filter((f, i) => (!formlar || formlar.includes(f)) && i % isci === n);
    for (const id of ids) { try { (await nabizla(s.p, s.p.evaluate(formYol, id))).forEach(b => B.push({ ...b, yer: id, form: id, profil: o.id })); say.form++; }
      catch (e) { B.push({ kural: 'takildi', yer: id, form: id, alan: '', mesaj: e.message.split('\n')[0], iz: '', profil: o.id }); await enCok(s.ctx.close(), 4000, '').catch(() => {}); s = await telefonAc(tarayici, R, o); } }
    await s.ctx.close(); } }));
  return { bulgu: topla(B), say };
}
module.exports = { yol };
if (require.main === module) (async () => {
  const R = require('./robot'), L = require('./profiller'), a = process.argv.slice(2), ids = a.filter(x => !x.startsWith('--')), fr = (a.find(x => x.startsWith('--form=')) || '').slice(7), t0 = Date.now(), t = await R.baslat();
  const s = await yol(t, R, { profiller: L.filter(o => (ids.length ? ids : ['matematik-ortaokul']).includes(o.id)), formlar: fr ? fr.split(',') : null }); await t.close(); require('./gezgin').yazdir(s, t0, 'yol.json');
})().catch(e => { console.error(e); process.exit(1); });
