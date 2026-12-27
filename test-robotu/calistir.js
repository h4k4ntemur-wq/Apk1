// Kullanım: node calistir.js [--kaydet] [--ekle] [profil-id | acemi | genel | gezgin ...]   (boşsa hepsi; --ekle: seçilenleri son tam denemenin üstüne yazar)   Ayrıntı: README.md
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = require('./robot'), profiller = require('./profiller'), ihtiyaclar = require('./ihtiyac'), denetle = require('./denetim'), genel = require('./genel'), Rapor = require('./rapor'), acemi = require('./acemi'), planTara = require('./plan-tara'), W = require('./word'), dogruluk = require('./dogruluk'), telefon = require('./telefon');
const CIKTI = path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti'));
const dosyaAdi = s => s.replace(/[^\p{L}\p{N}-]+/gu, '_').slice(0, 70);

async function profilTest(tarayici, o) {
  const klasor = path.join(CIKTI, o.id); fs.rmSync(klasor, { recursive: true, force: true }); fs.mkdirSync(klasor, { recursive: true });
  const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih), son = { id: o.id, baslik: o.baslik, tarih: o.tarih, belgeler: [] };
  son.profil = await R.profilDoldur(p, o); if (o.ogrenciler) await R.ogrenciEkle(p, o.rehber || o.siniflar.split(',')[0].trim(), o.ogrenciler);
  await R.git(p, '#/'); son.anasayfa = await R.metin(p, '#icerik'); await p.screenshot({ path: path.join(klasor, '_anasayfa.png'), fullPage: true });
  await R.git(p, '#/dosya'); son.dosyaIlk = await R.metin(p, '#icerik');
  const L = ihtiyaclar(o);
  for (const i of L) {
    const x = { k: i.k, grup: i.grup, ad: i.ad, neden: i.neden, s: i.s, sorunlar: [] }, oncekiHata = hatalar.length;
    try {
      const a = x.asistan = await R.asistanla(p, i);
      if (a.sinifSecenek) { const kd = { 'İlkokul': [1, 4], 'Ortaokul': [5, 8], 'Lise': [9, 12], 'Meslek Lisesi': [9, 12], 'İmam Hatip': o.iho ? [5, 8] : [9, 12] }[o.kademe], gir = o.siniflar + (o.okul2 ? ', 5, 6' : '');
        // Düzeyle seçilen evrakta ("7. sınıf") öğretmenin girdiği her kademenin bütün düzeyleri bilerek çıkar (app.js gecerliSiniflar); şubede ("7/A") yalnız girdiği sınıflar
        const kat = n => n < 5 ? 1 : n < 9 ? 2 : 3, girdigi = new Set((gir.match(/\d+/g) || []).map(n => kat(+n)));
        const f = kd ? a.sinifSecenek.filter(s => { const n = +(/\d+/.exec(s) || [0])[0]; return n && (n < kd[0] || n > kd[1]) && !(/^\d+\. sınıf$/.test(s.trim()) && girdigi.has(kat(n))) && !new RegExp('\\b' + n + '\\b').test(gir); }) : [];
        if (f.length) x.sorunlar.push(['liste', 'Sınıf sorusunda öğretmenin kademesinde olmayan sınıflar çıkıyor: ' + f.join(', ')]); }
      if (i.sinavsiz) { const f = (a.sinifSecenek || []).filter(s => { const n = +(/\d+/.exec(s) || [0])[0]; if (!n) return false; return n < 5 || !new RegExp('\\b' + n + '(?!\\d)').test(o.siniflar); }); if (f.length) x.sorunlar.push(['liste', 'Sınav evrakında öğretmenin girmediği sınıf ya da ilkokul sınıfı çıkıyor: ' + f.join(', ')]); }
      a.notlar.forEach(n => x.sorunlar.push([/iki kez/.test(n) ? 'liste' : 'secenek', n]));
      if (i.kapali) { // bu kademede bilerek kapalı evrak: açılmamalı, önerilmemeli, asistan bulamadığını söylemeli
        x.durum = 'kademede kapalı'; const oneri = await p.$$eval('[data-sb]', l => l.map(e => e.getAttribute('data-sb')));
        if (!a.bulunamadi) x.sorunlar.push(['hata', '“' + i.soz + '” yazınca “Bunu bulamadım” demedi, çıkan: ' + (a.yanlis || []).join(', ')]);
        else if (oneri.some(s => i.kapali.includes(s))) x.sorunlar.push(['hata', '“' + i.soz + '” yazınca kademede kapalı evrak öneriliyor']);
      }
      else if (i.s === null) { x.durum = 'uygulamada yok'; }
      else if (i.s[0] === '#') { x.durum = a.acildi ? 'açıldı' : 'bulunamadı'; if (!a.acildi) x.sorunlar.push(['hata', '“' + i.soz + '” yazınca sayfa açılmadı: ' + a.yerine]); else x.metin = await R.metin(p, '#icerik'); }
      else {
        if (!a.hazir) {
          x.sorunlar.push(['arama', '“' + i.soz + '” yazınca ' + (a.bulunamadi ? '“bulamadım” dedi' : 'doğru evrak çıkmadı, çıkanlar: ' + (a.yanlis || []).join(', '))]);
          const id = i.s; Object.assign(a, await R.asistanla(p, { ...i, soz: await p.evaluate(id => Sablonlar.bul(id).ad, id) })); // tam adıyla yeniden dener
        }
        if (!a.hazir) x.durum = 'hazırlanamadı';
        else {
          x.form = await R.formVeOnizle(p, i);
          const b = await R.belgeOku(p), ad = dosyaAdi(i.k);
          fs.writeFileSync(path.join(klasor, ad + '.txt'), b.metin);
          x.word = await R.wordIndir(p, klasor, ad); x.durum = 'hazır'; x.sorunlar.push(...denetle(o, i, b));
          const wf = W.karsilastir(await W.onizlemeOku(p), W.wordOku(x.word.yol)); if (wf) x.sorunlar.push(['hata', wf]);
          x.word.yol = path.basename(x.word.yol);
        }
      }
    } catch (e) { x.durum = 'takıldı'; x.sorunlar.push(['hata', 'Robot takıldı: ' + e.message.split('\n')[0]]); await p.screenshot({ path: path.join(klasor, 'HATA_' + dosyaAdi(i.k) + '.png') }).catch(() => {}); }
    hatalar.slice(oncekiHata).forEach(h => x.sorunlar.push(['hata', h]));
    son.belgeler.push(x);
  }
  // Müfettiş gözüyle: Öğretmen Dosyası bu öğretmene ne diyor?
  await R.git(p, '#/dosya'); son.dosyaSon = await R.metin(p, '#icerik'); await p.screenshot({ path: path.join(klasor, '_dosya.png'), fullPage: true });
  await R.git(p, '#/belgeler'); await p.evaluate(() => document.querySelectorAll('details.belge-klasor').forEach(d => { d.open = true; })); son.belgelerim = await p.locator('.satir.belge').allInnerTexts();
  await R.git(p, '#/takvim'); son.takvim = await R.metin(p, '#icerik');
  await ctx.close();
  // Word dosyaları gerçekten açılıyor mu, kaç sayfa?
  const dx = fs.readdirSync(klasor).filter(f => f.endsWith('.docx')).map(f => path.join(klasor, f));
  if (dx.length && !process.env.HIZLI) {
    const pdf = path.join(klasor, 'pdf'); fs.mkdirSync(pdf);
    try { execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', pdf, ...dx], { stdio: 'pipe', timeout: 600000 }); } catch (e) { son.wordHata = e.message.slice(0, 200); }
    son.belgeler.forEach(x => { if (!x.word) return; const f = path.join(pdf, x.word.yol.replace('.docx', '.pdf'));
      if (!fs.existsSync(f)) return x.sorunlar.push(['hata', 'Word dosyası açılmadı']);
      x.word.sayfa = +(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [f]).toString()) || [0, 0])[1]; if (x.s === 'yillik-plan' && x.word.sayfa > 40) x.sorunlar.push(['uzun', 'Yıllık plan ' + x.word.sayfa + ' sayfa çıkıyor']); });
  }
  return son;
}
module.exports = { profilTest };
if (require.main === module) (async () => {
  const kaydet = process.argv.includes('--kaydet'), ekle = process.argv.includes('--ekle'), sec = process.argv.slice(2).filter(a => !a.startsWith('--')), var_ = id => !sec.length || sec.includes(id), liste = profiller.filter(o => var_(o.id)), tam = !sec.length || ekle;
  fs.mkdirSync(CIKTI, { recursive: true });
  const TAM = path.join(CIKTI, 'sonuc.json'), tarayici = await R.baslat();
  const eski = ekle && fs.existsSync(TAM) ? JSON.parse(fs.readFileSync(TAM, 'utf8')) : { profiller: [] }, sonuc = { zaman: new Date().toISOString(), genel: eski.genel, profiller: eski.profiller.filter(s => !sec.includes(s.id)) };
  // Profiller üçer üçer çalışır; rapor sırayla yazılır ki "daha önce yazıldı" süzmesi hep aynı sonucu versin
  const bitti = (s, t0) => { sonuc.profiller.push(s); const say = d => s.belgeler.filter(b => b.durum === d).length;
    console.log(s.id.padEnd(22), 'ihtiyaç', s.belgeler.length, '| hazır', say('hazır'), '| açıldı', say('açıldı'), '| yok', say('uygulamada yok'), '| sorunlu', s.belgeler.filter(b => b.sorunlar.length).length, '|', Math.round((Date.now() - t0) / 1000) + ' sn'); };
  const kuyruk = liste.slice(), isci = async () => { let o; while ((o = kuyruk.shift())) { const t0 = Date.now(); bitti(await profilTest(tarayici, o), t0); } };
  await Promise.all([isci(), isci(), isci()]);
  if (var_('acemi')) { const t0 = Date.now(); bitti(await acemi(tarayici, R), t0); }
  const sirasi = s => { const n = profiller.findIndex(o => o.id === s.id); return n < 0 ? 999 : n; }; sonuc.profiller.sort((a, b) => sirasi(a) - sirasi(b));
  if (var_('genel')) {
    const D = require('./dosya-test')(tarayici, profiller.find(o => o.id === 'bilisim-ortaokul')); sonuc.genel = [...await genel(tarayici, R, CIKTI), ...await dogruluk(tarayici, R, CIKTI), ...await telefon(tarayici, R)]; const P = planTara(), k = P.filter(x => x.sorunlar.some(y => !/birebir aynı/.test(y)));
    sonuc.genel.push({ ad: 'Bütün yıllık planların metni temiz (' + P.length + ' ders ve sınıf)', gecti: !k.length, ayrinti: k.length + ' planda bozukluk var: ' + k.map(x => x.ders + ' ' + x.sinif).join(', ') });
    const ds = await D; sonuc.genel.push({ ad: 'Öğretmen Dosyası: evraklar tek tek hazırlanıp ekleniyor (' + ds.denenen + ' evrak)', gecti: !ds.y.length && ds.denenen > 0, ayrinti: ds.y.join('; ') });
    sonuc.genel.forEach(g => console.log(g.gecti ? 'GEÇTİ ' : 'KALDI ', g.ad, g.gecti ? '' : '→ ' + g.ayrinti)); }
  if (var_('gezgin') && sec.length) { const g = await require('./insan')(tarayici, R); g.forEach(x => console.log(x.gecti ? 'GEÇTİ ' : 'KALDI ', x.ad, x.gecti ? '' : '→ ' + x.ayrinti)); sonuc.genel = [...(sonuc.genel || []), ...g]; }
  await tarayici.close(); fs.writeFileSync(tam ? TAM : path.join(CIKTI, 'sonuc-kismi.json'), JSON.stringify(sonuc, null, 1));
  const RAPOR = path.join(CIKTI, tam ? 'rapor' : 'rapor-kismi'), gorulen = { sorun: new Map(), yok: new Set() }; fs.rmSync(RAPOR, { recursive: true, force: true }); fs.mkdirSync(RAPOR);
  const raporlar = sonuc.profiller.map((s, n) => { const m = Rapor.profilRaporu(s, gorulen); fs.writeFileSync(path.join(RAPOR, String(n + 1).padStart(2, '0') + '-' + s.id + '.md'), m); return m; });
  const fark = Rapor.karsilastir(sonuc, kaydet), g = (sonuc.genel || []).map(g => '- ' + (g.gecti ? 'Geçti: ' : '**Kaldı:** ') + g.ad + (g.gecti ? '' : '. ' + g.ayrinti));
  fs.writeFileSync(path.join(RAPOR, '00-tamami.md'), [fark, ...raporlar, g.length ? '## Her öğretmende denenen kullanım testleri\n\n' + g.join('\n') : ''].join('\n'));
  if (tam) fs.writeFileSync(path.join(CIKTI, 'tablo.csv'), Rapor.tablo(sonuc)); console.log('Rapor: ' + path.join(RAPOR, '00-tamami.md'));
  // --sart: yayın kapısı. Genel testlerden ya da acemi denemesinden biri kalırsa program hata koduyla biter ve sürüm yayınlanmaz
  if (process.argv.includes('--sart')) {
    const ac = sonuc.profiller.find(s => s.id === 'acemi'), n = (sonuc.genel || []).length + (ac ? ac.belgeler.length : 0);
    const kalan = [...(sonuc.genel || []).filter(g => !g.gecti).map(g => g.ad + ': ' + g.ayrinti), ...(ac ? ac.belgeler : []).filter(b => b.sorunlar.length).map(b => 'Acemi, ' + b.ad + ': ' + b.sorunlar.map(x => x[1]).join('; '))];
    if (!n) kalan.push('Hiçbir test çalışmadı'); if (!sec.includes('gezgin') && (!sec.includes('genel') || !ac)) kalan.push('Genel ve acemi testlerinin ikisi de çalışmalı');
    const yazi = kalan.length ? '### Sürüm yayınlanmadı: ' + kalan.length + ' test kaldı\n\n' + kalan.map(k => '- ' + k.replace(/\s+/g, ' ').slice(0, 600)).join('\n') : '### ' + n + ' testin hepsi geçti';
    console.log('\n' + yazi); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, yazi + '\n\n'); process.exitCode = kalan.length ? 1 : 0;
  }
})();
