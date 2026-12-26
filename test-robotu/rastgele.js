// Her testte değişen 20 öğretmen. Bilgileri rastgele seçilir ama dağılımı dengelidir:
// kademeler sabit kotayla, branşlar önceki denemelerde en az çıkanlardan, öbür özellikler (ay, sınıf sayısı, yazım, görev…) karılmış desteden gelir.
// Kullanım: node rastgele.js [--sayi 20] [--goster] [--hatali] [evrak] [form] [liste] [dosya]    --goster: yalnız öğretmenleri yazar, --hatali: önceki denemede sorun çıkaranları, --ayni: son üretilen öğretmenlerin hepsini yeniden dener
// Yayın kapısında çalışmaz: rastgele bir öğretmen yüzünden sürüm durmasın.
const fs = require('fs'), path = require('path');
const R = require('./robot'), sabit = require('./profiller');
const GECMIS = path.join(__dirname, 'rastgele-gecmis.json'), HATALI = path.join(__dirname, 'rastgele-hatali.json');
const CIKTI = path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti')), oku = (f, b) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : b;

const KOTA = { 'Ortaokul': 5, 'İlkokul': 4, 'Lise': 3, 'Okul Öncesi': 2, 'Meslek Lisesi': 2, 'İmam Hatip': 2, 'Özel Eğitim': 1, 'Rehberlik (RAM / PDR)': 1 };
const DUZEY = { 'Ortaokul': [5, 6, 7, 8], 'İlkokul': [1, 2, 3, 4], 'Lise': [9, 10, 11, 12], 'Meslek Lisesi': [9, 10, 11, 12], 'Özel Eğitim': [5, 6, 7, 8] };
const SINIF_DERS = { 1: ['Türkçe', 'Matematik', 'Hayat Bilgisi'], 2: ['Türkçe', 'Matematik', 'Hayat Bilgisi'], 3: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri'], 4: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İnsan Hakları, Vatandaşlık ve Demokrasi', 'Trafik Güvenliği'] };
const AD = ['Ali', 'Şule', 'Çağrı', 'Gülşah', 'İbrahim', 'Ümmügülsüm', 'Özgür', 'Naz', 'Muhammed Emin', 'Iraz', 'Fatma Zehra', 'Doğukan'], SOYAD = ['Öz', 'Yıldırım', 'Çağlayangil', 'Şimşek', 'Ağaoğlu', 'İnce', 'Karaosmanoğlu', 'Güneş', 'Üstündağ', 'Er'];
const YER = [['Ankara', 'Çankaya'], ['İstanbul', 'Üsküdar'], ['Şanlıurfa', 'Siverek'], ['Iğdır', 'Tuzluca'], ['İzmir', 'Karşıyaka'], ['Trabzon', 'Of'], ['Afyonkarahisar', 'Sinanpaşa'], ['Muğla', 'Fethiye']];
const OKULADI = ['Şehit Öğretmen Aybüke Yalçın', 'Atatürk', 'Çağdaş', '15 Temmuz Şehitleri', 'Ülkü', 'Prof. Dr. İhsan Doğramacı', 'Gazi', 'Yeşilova Köyü'], TUR = { 'Okul Öncesi': 'Anaokulu', 'İlkokul': 'İlkokulu', 'Ortaokul': 'Ortaokulu', 'Lise': 'Anadolu Lisesi', 'Meslek Lisesi': 'Mesleki ve Teknik Anadolu Lisesi', 'Özel Eğitim': 'Özel Eğitim Uygulama Okulu', 'Rehberlik (RAM / PDR)': 'Ortaokulu' };
// Ara tatil, yarıyıl ve bayramlar: evrak tarihi bugüne düştüğü için bu günlerde açan öğretmen yanlış uyarı üretir
const KAPALI = [['2026-10-28', '2026-10-29'], ['2026-11-16', '2026-11-20'], ['2027-01-01', '2027-01-01'], ['2027-01-25', '2027-02-05'], ['2027-03-08', '2027-03-12'], ['2027-04-23', '2027-04-23'], ['2027-05-16', '2027-05-19']];
const AYLAR = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'];

const zar = n => Math.floor(Math.random() * n), kar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = zar(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Karılmış deste: değerler bitmeden aynısı yeniden gelmez, böylece her değer eşit sayıda çıkar
const deste = d => { let k = []; return () => (k.length ? k : (k = kar(d))).pop(); };

// Branş, ders ve kulüp listeleri uygulamanın kendisinden okunur; uygulamaya yeni branş gelirse kendiliğinden seçime girer
async function secenekler(t) {
  const { p, ctx } = await R.ac(t, '2026-10-14T10:00:00'), K = {}; await R.git(p, '#/profil'); await p.waitForSelector('#p_kademe');
  for (const k of Object.keys(KOTA)) { await p.selectOption('#p_kademe', k); await R.bekle(p, 60);
    K[k] = await p.evaluate(() => ({ brans: [...new Set([...document.querySelectorAll('#p_brans option')].map(o => o.textContent).filter(x => x && !/^Branş seç|Listede yok/.test(x)))], dersler: [...document.querySelectorAll('[data-ders]')].map(e => { const d = e.innerText.replace(/^✓\s*/, '').trim(); return [d, App.dersSiniflari(d) || []]; }) })); }
  await R.git(p, '#/form/kulup-plan/yeni'); await p.waitForSelector('#form'); const kulup = await p.$$eval('#form .alan[data-k="kulup"] select option', l => l.map(o => o.textContent.trim()).filter(x => /Kulübü/.test(x)));
  await ctx.close(); return { K, kulup: kulup.length ? kulup : [...new Set(sabit.map(o => o.kulup).filter(Boolean))] };
}

function uret({ K, kulup }, sayi, gecmis) {
  const kademeler = Object.entries(KOTA).flatMap(([k, n]) => Array(n).fill(k)), L = [], kac = {}, brKullan = {};
  const cek = { ay: deste(AYLAR), n: deste([1, 1, 2, 3, 4, 6, 10]), yazim: deste(['/', '', '/']), sube: deste(['A', 'B', 'C', 'D', 'F']), ekDers: deste([0, 1, 1, 2, 4]), uymayan: deste([1, 0, 0, 0]), rehber: deste([1, 1, 0]), kulup: deste([1, 1, 0]), k: deste(kulup), okul2: deste([1, 0, 0, 0, 0]), zumre: deste([0, 1, 4]), ogr: deste([0, 1, 12, 28, 45]), duzey: deste([0, 1, 2, 3]), harf: () => kar(['A', 'B', 'C', 'D', 'E', 'F']),
    gun: deste(sabit.flatMap(o => o.gunler).filter(g => g[1])), ad: deste(AD), soyad: deste(SOYAD), yer: deste(YER), okul: deste(OKULADI), dyk: deste([1, 0, 0]), bep: deste([1, 0, 0]), gezi: deste([1, 0, 0, 0]), tubitak: deste([1, 0, 0, 0]), mufettis: deste([1, 0, 0, 0]), degerKurul: deste([1, 0, 0, 0]), egzersiz: deste([1, 0, 0, 0]) };
  const kisi = () => cek.ad() + ' ' + cek.soyad(), okul = tur => { const [il, ilce] = cek.yer(); return { okul: cek.okul() + ' ' + tur, il, ilce, mudur: kisi(), mudurYrd: zar(2) ? kisi() : '' }; };
  while (L.length < sayi) for (const kademe of kademeler) { if (L.length >= sayi) break;
    const sira = kac[kademe] = (kac[kademe] || 0) + 1, pdr = /PDR/.test(kademe), oo = kademe === 'Okul Öncesi', ozel = kademe === 'Özel Eğitim', iho = kademe === 'İmam Hatip' && sira % 2 === 1, sinifci = kademe === 'İlkokul' && sira % 2 === 1;
    // Branş: bu denemede ve öncekilerde en az çıkan. Özel eğitim ve rehberlik kendi kotasından gelir
    const duz = K[kademe].brans.filter(b => oo ? b === 'Okul Öncesi' : ozel ? b === 'Özel Eğitim' : pdr ? /Rehberlik/.test(b) : sinifci ? b === 'Sınıf' : !/^(Sınıf|Özel Eğitim|Kütüphanecilik)$|Rehberlik/.test(b) && (!iho || K['Ortaokul'].brans.includes(b))), puan = b => (gecmis[kademe + '|' + b] || 0) * 10 + (brKullan[b] || 0);
    // Meslek lisesinde bir alan, bir kültür dersi öğretmeni
    const meslekAlan = kademe === 'Meslek Lisesi' && sira % 2 === 1 ? duz.filter(b => !K['Lise'].brans.includes(b)) : kademe === 'Meslek Lisesi' ? duz.filter(b => K['Lise'].brans.includes(b)) : duz;
    const brans = kar(meslekAlan).sort((a, b) => puan(a) - puan(b))[0]; brKullan[brans] = (brKullan[brans] || 0) + 1; gecmis[kademe + '|' + brans] = (gecmis[kademe + '|' + brans] || 0) + 1;
    const dz = kademe === 'İmam Hatip' ? DUZEY[iho ? 'Ortaokul' : 'Lise'] : DUZEY[kademe] || [], dersK = K[kademe].dersler, y = cek.yazim(), kb = brans === 'Bilişim Teknolojileri' && dz[0] === 5 ? 'Bilişim Teknolojileri ve Yazılım' : brans, bransDuzey = ((dersK.find(x => x[0] === kb) || [0, []])[1]).filter(x => dz.includes(x));
    let siniflar = [];
    if (oo) siniflar = [[4, 5][sira % 2] + ' Yaş ' + cek.sube()].concat(zar(2) ? [] : ['3 Yaş ' + cek.sube()]);
    else if (sinifci || ozel) { const n = dz[cek.duzey()]; siniflar = [n + y + cek.sube()]; }
    else if (!pdr) { const olur = bransDuzey.length ? bransDuzey : dz, n = cek.n(), g = kar(olur), h = zar(3) ? ['A', 'B', 'C', 'D', 'E', 'F'] : cek.harf(), s = new Set(); for (let i = 0; s.size < n && i < 60; i++) s.add(g[i % g.length] + y + h[Math.floor(i / g.length) % 6]); siniflar = [...s].sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b, 'tr')); }
    const kendi = [...new Set(siniflar.map(s => parseInt(s)))], uymayan = !oo && !pdr && !ozel && !sinifci && cek.uymayan();
    // Ek dersler: çoğu sınıflarına uyar; dört öğretmenden birinde bir ders hiçbir sınıfına uymaz (sonradan sınıf ekleyecek öğretmen)
    const uyan = dersK.filter(([d, s]) => d !== kb && s.some(n => kendi.includes(n))), uymaz = dersK.filter(([d, s]) => d !== kb && s.some(n => dz.includes(n)) && !s.some(n => kendi.includes(n)));
    const dersler = sinifci ? [...SINIF_DERS[kendi[0]], 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun'] : ozel ? ['Türkçe', 'Matematik'] : oo || pdr ? [] : kar(uyan).slice(0, cek.ekDers()).map(x => x[0]).concat(uymayan && uymaz.length ? kar(uymaz).slice(0, 1).map(x => x[0]) : []);
    const ay = cek.ay(); let tarih; do tarih = new Date(ay + '-' + String(1 + zar(28)).padStart(2, '0') + 'T10:00:00Z'); while ([0, 6].includes(tarih.getUTCDay()) || KAPALI.some(([a, b]) => tarih.toISOString().slice(0, 10) >= a && tarih.toISOString().slice(0, 10) <= b));
    const rehber = siniflar.length && (sinifci || oo || ozel || cek.rehber()) ? siniflar[zar(siniflar.length)] : '', ad = kisi(), nz = pdr || oo ? 0 : cek.zumre(), ogr = pdr ? 0 : Math.min(cek.ogr(), ozel ? 8 : oo ? 22 : 99), ust = !oo && !pdr && !ozel && kademe !== 'İlkokul', o = okul(kademe === 'İmam Hatip' ? iho ? 'İmam Hatip Ortaokulu' : 'Anadolu İmam Hatip Lisesi' : TUR[kademe]);
    const p = { id: 'rastgele-' + String(L.length + 1).padStart(2, '0'), ad, unvan: 'Öğretmeni', telefon: '0500 000 00 00', adres: 'Deneme Mah. Test Sok. No: 1', tarih: tarih.toISOString().slice(0, 10) + 'T' + ['08', '10', '13', '21'][zar(4)] + ':00:00', kademe, brans, dersler, ...o,
      siniflar: siniflar.join(', '), rehber, kulup: !pdr && !oo && !ozel && cek.kulup() ? cek.k() : '', gunler: pdr ? [] : [cek.gun()], zumre: nz ? [ad, ...Array(nz).fill().map(kisi)].map(x => x + ' - ' + brans + ' Öğretmeni').join('\n') : '', dersDuzey: Object.fromEntries(dersK.filter(x => x[1].length).map(x => [x[0], x[1]])) };
    if (bransDuzey.length) p.dersDuzey[brans] = bransDuzey;
    if (ogr) p.ogrenciler = ['101 Deniz Yılmaz', ...Array(ogr - 1).fill().map((_, i) => (102 + i) + ' ' + kisi())].join('\n');
    if (iho) p.iho = true; if (pdr) p.pdr = true; if (ozel) { p.ozel = true; p.bep = siniflar[0]; } if (kademe === 'Meslek Lisesi' && sira % 2 === 1) p.koordinator = true;
    if (cek.okul2() && !oo && !pdr) p.okul2 = okul(TUR[kademe] || 'Ortaokulu');
    if (ust) { const son = Math.max(...kendi); if (bransDuzey.includes(son) && !/Beden|Müzik|Görsel|Teknoloji|Arapça|Almanca|Fransızca/.test(brans) && cek.dyk()) p.dyk = son + '. sınıf'; if (cek.tubitak()) p.tubitak = true; if (cek.degerKurul()) p.degerKurul = true; if (/Beden|Müzik/.test(brans) || cek.egzersiz()) p.egzersiz = true; }
    if (!oo && !pdr && !ozel && (bransDuzey.length || sinifci) && cek.bep()) p.bep = siniflar[0]; if (!pdr && cek.gezi()) p.gezi = true; if (cek.mufettis()) p.mufettis = true; if (sinifci && (kendi[0] === 2 || kendi[0] === 3)) p.iyep = true; if (sinifci && kendi[0] === 1) p.okumaBayrami = true;
    p.baslik = brans + ', ' + kademe + (siniflar.length ? ', ' + p.siniflar : '') + (dersler.length && !sinifci ? ' + ' + dersler.join(', ') : '') + ', ' + tarih.toISOString().slice(0, 10) + (ogr ? ', ' + ogr + ' öğrenci' : ''); L.push(p); }
  return L;
}
module.exports = { secenekler, uret };

if (require.main === module) (async () => {
  const A = process.argv, t0 = Date.now(), sayi = +(A[A.indexOf('--sayi') + 1] * (A.includes('--sayi') ? 1 : NaN)) || 20, t = await R.baslat(), gecmis = oku(GECMIS, {}), eski = oku(HATALI, []);
  const L = A.includes('--hatali') ? eski : A.includes('--ayni') ? oku(path.join(CIKTI, 'rastgele-liste.json'), []) : uret(await secenekler(t), sayi, gecmis); L.forEach(o => console.log(o.id.padEnd(12), o.baslik)); fs.mkdirSync(CIKTI, { recursive: true }); fs.writeFileSync(path.join(CIKTI, 'rastgele-liste.json'), JSON.stringify(L)); if (A.includes('--goster') || !L.length) return t.close();
  const { profilTest } = require('./calistir'), mantik = require('./mantik'), sinif = require('./sinif-liste'), dosya = require('./dosya-test'), H = new Map(), kim = {}, say = { evrak: 0, form: 0, liste: 0, dosya: 0 }, plansiz = new Set();
  // MEB planı uygulamada olmayan ders: form bunu söylüyorsa sorun değildir, ayrıca yazılır
  // Uyarıya öğretmenin kendi profiliyle bakılır; başka profille bakmak yanlış sonuç verir
  const planUyarilari = async (o, L) => { const V = {}; if (!L.length) return V; const { p, ctx } = await R.ac(t, o.tarih); await R.profilDoldur(p, o);
    for (const x of L) V[x] = await p.evaluate(async x => { const [d, n] = x.split('|'); location.hash = '#/'; await new Promise(r => setTimeout(r, 50)); location.hash = '#/form/yillik-plan/yeni/' + encodeURIComponent(JSON.stringify({ ders: d, sinif: n + '. sınıf' })); await new Promise(r => setTimeout(r, 400)); return /MEB planı bulunamadı/i.test((document.querySelector('#icerik') || {}).innerText || ''); }, x);
    await ctx.close(); return V; };
  // Dersler başlamadan sınav kâğıdında işlenmiş çıktı olmaması doğaldır, sorun sayılmaz
  // Aynı sorun bir kez yazılır; kaç öğretmende çıktığı yanında durur
  const yaz = (o, yer, m, ayri = '') => { const k = yer + ayri + ' → ' + m.replace(/\d+/g, '#').replace(/“[^”]*”/g, '“…”').slice(0, 90); if (!H.has(k)) H.set(k, { ornek: yer + ' → ' + m, kim: new Set() }); H.get(k).kim.add(o.id); (kim[o.id] = kim[o.id] || o); };
  const TURLER = ['evrak', 'form', 'liste', 'dosya'], secili = TURLER.filter(x => A.includes(x)), isler = (secili.length ? secili : TURLER).flatMap(x => L.map(o => [x, o])), SURE = 240000;
  const sureli = is => { let z; return Promise.race([is, new Promise((_, r) => { z = setTimeout(() => r(new Error(SURE / 1000 + ' saniyede bitmedi')), SURE); })]).finally(() => clearTimeout(z)); };
  const isci = async () => { let x; while ((x = isler.shift())) { const [tur, o] = x, b0 = Date.now(); try {
    if (tur === 'evrak') { const s = await sureli(profilTest(t, o)); say.evrak += s.belgeler.length; const dersi = b => { const m = /^(.*) (\d+)\. sınıf/.exec(b.ad); return m ? m[1] + '|' + m[2] : ''; }, bosMu = b => b.s === 'yillik-plan' && b.sorunlar.some(q => /MEB planı gelmedi/.test(q[1])), V = await planUyarilari(o, s.belgeler.filter(bosMu).map(dersi).filter(Boolean)); s.profil.not.forEach(n => yaz(o, 'Profil', n)); s.belgeler.forEach(b => { const bos = bosMu(b);
      if (bos && V[dersi(b)]) { plansiz.add(dersi(b).replace('|', ' ')); return; } if (bos) return yaz(o, 'Yıllık plan', 'plan boş geliyor: ' + b.ad.replace(/ \d+\. sınıf.*/, ''), b.ad.replace(/ \d+\. sınıf.*/, '')); if (/uygulamada yok|bulunamadı/.test(b.durum) && !b.sorunlar.length) yaz(o, b.ad, b.durum); b.sorunlar.forEach(q => yaz(o, b.s === 'yillik-plan' ? b.ad : b.ad.replace(/ \(.*/, ''), q[1])); }); }
    else if (tur === 'form') (await sureli(mantik(t, o))).forEach(f => { say.form++; f.sorun.filter(m => !(o.tarih < '2026-09-21' && /çıktıları boş/.test(m))).forEach(m => yaz(o, f.ad, m)); });
    else if (tur === 'dosya') { const r = await sureli(dosya(t, o)); say.dosya += r.denenen; r.y.forEach(m => yaz(o, 'Öğretmen Dosyası', m)); }
    else { const r = await sureli(sinif(t, o)); say.liste += r.liste; r.S.forEach(q => yaz(o, q.yer, 'şube ile düzey karışık: ' + q.o)); r.D.forEach(q => yaz(o, q.yer, (q.eksik.length ? 'derste eksik sınıf' : 'derse uymayan sınıf') + ' (' + q.d + ': ' + q.o + ')')); }
  } catch (e) { yaz(o, 'Robot', tur + ' denemesi yarıda kaldı: ' + e.message.split('\n')[0]); }
    console.log('  ' + o.id + ' ' + tur + ' ' + Math.round((Date.now() - b0) / 1000) + ' sn'); } };
  await Promise.all(Array.from({ length: +process.env.KOL || 8 }, isci)); await Promise.race([t.close(), new Promise(r => setTimeout(r, 3000))]);
  const S = [...H.values()].sort((a, b) => b.kim.size - a.kim.size); console.log('\n' + S.map(h => '✗ ' + h.ornek + ' [' + (h.kim.size > 3 ? h.kim.size + ' öğretmen' : [...h.kim].join(', ')) + ']').join('\n'));
  if (plansiz.size) console.log('\nMEB planı uygulamada yok, form bunu söylüyor: ' + [...plansiz].join(', '));
  console.log('\n' + L.length + ' öğretmen, ' + say.evrak + ' evrak, ' + say.form + ' form, ' + say.liste + ' sınıf listesi, dosyaya ' + say.dosya + ' ekleme denendi; ' + S.length + ' ayrı sorun, ' + Math.round((Date.now() - t0) / 1000) + ' sn');
  fs.writeFileSync(path.join(CIKTI, 'rastgele.json'), JSON.stringify({ zaman: new Date().toISOString(), ogretmenler: L, sorunlar: S.map(h => ({ sorun: h.ornek, kim: [...h.kim] })) }, null, 1));
  if (!A.includes('--hatali') && !A.includes('--ayni')) fs.writeFileSync(GECMIS, JSON.stringify(gecmis, null, 1)); fs.writeFileSync(HATALI, JSON.stringify(Object.values(kim), null, 1)); process.exit(S.length ? 1 : 0);
})();
