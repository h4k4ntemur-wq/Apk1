// Kullanım: node calistir.js [--kaydet] [profil-id ...]   (boşsa hepsi)   Ayrıntı: README.md
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = require('./robot'), profiller = require('./profiller'), ihtiyaclar = require('./ihtiyac'), denetle = require('./denetim'), genel = require('./genel'), Rapor = require('./rapor');
const CIKTI = path.resolve(process.env.CIKTI || path.join(__dirname, 'cikti'));
const dosyaAdi = s => s.replace(/[^\p{L}\p{N}-]+/gu, '_').slice(0, 70);

async function profilTest(tarayici, o) {
  const klasor = path.join(CIKTI, o.id); fs.rmSync(klasor, { recursive: true, force: true }); fs.mkdirSync(klasor, { recursive: true });
  const { p, ctx, hatalar } = await R.ac(tarayici, o.tarih), son = { id: o.id, baslik: o.baslik, tarih: o.tarih, belgeler: [] };
  son.profil = await R.profilDoldur(p, o);
  await R.git(p, '#/'); son.anasayfa = await R.metin(p, '#icerik'); await p.screenshot({ path: path.join(klasor, '_anasayfa.png'), fullPage: true });
  await R.git(p, '#/dosya'); son.dosyaIlk = await R.metin(p, '#icerik');
  const L = ihtiyaclar(o);
  for (const i of L) {
    const x = { k: i.k, grup: i.grup, ad: i.ad, neden: i.neden, s: i.s, sorunlar: [] }, oncekiHata = hatalar.length;
    try {
      const a = x.asistan = await R.asistanla(p, i);
      if (a.sinifSecenek) { const kd = { 'İlkokul': [1, 4], 'Ortaokul': [5, 8], 'Lise': [9, 12], 'Meslek Lisesi': [9, 12], 'İmam Hatip': o.iho ? [5, 8] : [9, 12] }[o.kademe], gir = o.siniflar + (o.okul2 ? ', 5, 6' : '');
        const f = kd ? a.sinifSecenek.filter(s => { const n = +(/\d+/.exec(s) || [0])[0]; return n && (n < kd[0] || n > kd[1]) && !new RegExp('\\b' + n + '\\b').test(gir); }) : [];
        if (f.length) x.sorunlar.push(['liste', 'Sınıf sorusunda öğretmenin kademesinde olmayan sınıflar çıkıyor: ' + f.join(', ')]); }
      a.notlar.forEach(n => x.sorunlar.push(['secenek', n]));
      if (i.s === null) { x.durum = 'uygulamada yok'; }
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
          x.word.yol = path.basename(x.word.yol);
        }
      }
    } catch (e) { x.durum = 'takıldı'; x.sorunlar.push(['hata', 'Robot takıldı: ' + e.message.split('\n')[0]]); await p.screenshot({ path: path.join(klasor, 'HATA_' + dosyaAdi(i.k) + '.png') }).catch(() => {}); }
    hatalar.slice(oncekiHata).forEach(h => x.sorunlar.push(['hata', h]));
    son.belgeler.push(x);
  }
  // Müfettiş gözüyle: Öğretmen Dosyası bu öğretmene ne diyor?
  await R.git(p, '#/dosya'); son.dosyaSon = await R.metin(p, '#icerik'); await p.screenshot({ path: path.join(klasor, '_dosya.png'), fullPage: true });
  await R.git(p, '#/belgeler'); son.belgelerim = await p.locator('.satir.belge').allInnerTexts();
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
(async () => {
  const kaydet = process.argv.includes('--kaydet'), sec = process.argv.slice(2).filter(a => a !== '--kaydet'), liste = profiller.filter(o => !sec.length || sec.includes(o.id)); fs.mkdirSync(CIKTI, { recursive: true });
  const tarayici = await R.chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } }), sonuc = { zaman: new Date().toISOString(), profiller: [] };
  // Profiller üçer üçer çalışır, raporlar yine sırayla yazılır ki "daha önce yazıldı" süzmesi hep aynı sonucu versin
  const RAPOR = path.join(CIKTI, sec.length ? 'rapor-kismi' : 'rapor'); fs.rmSync(RAPOR, { recursive: true, force: true }); fs.mkdirSync(RAPOR);
  const biten = new Map(), gorulen = { sorun: new Map(), yok: new Set() }, raporlar = []; let sira = 0;
  const raporla = () => { while (sira < liste.length && biten.has(liste[sira].id)) { const s = biten.get(liste[sira].id), m = Rapor.profilRaporu(s, gorulen); sira++; raporlar.push(m); fs.writeFileSync(path.join(RAPOR, String(sira).padStart(2, '0') + '-' + s.id + '.md'), m); } };
  const kuyruk = liste.slice(), isci = async () => { let o; while ((o = kuyruk.shift())) { const t0 = Date.now(), s = await profilTest(tarayici, o); sonuc.profiller.push(s); biten.set(o.id, s); raporla();
    const say = d => s.belgeler.filter(b => b.durum === d).length;
    console.log(o.id.padEnd(22), 'ihtiyaç', s.belgeler.length, '| hazır', say('hazır'), '| açıldı', say('açıldı'), '| yok', say('uygulamada yok'), '| sorunlu', s.belgeler.filter(b => b.sorunlar.length).length, '|', Math.round((Date.now() - t0) / 1000) + ' sn'); } };
  await Promise.all([isci(), isci(), isci()]);
  sonuc.profiller.sort((a, b) => profiller.findIndex(o => o.id === a.id) - profiller.findIndex(o => o.id === b.id));
  if (!sec.length) { sonuc.genel = await genel(tarayici, R, CIKTI); sonuc.genel.forEach(g => console.log(g.gecti ? 'GEÇTİ ' : 'KALDI ', g.ad, g.gecti ? '' : '→ ' + g.ayrinti)); }
  await tarayici.close(); fs.writeFileSync(path.join(CIKTI, sec.length ? 'sonuc-kismi.json' : 'sonuc.json'), JSON.stringify(sonuc, null, 1));
  const fark = Rapor.karsilastir(sonuc, kaydet), g = (sonuc.genel || []).map(g => '- ' + (g.gecti ? 'Geçti: ' : '**Kaldı:** ') + g.ad + (g.gecti ? '' : '. ' + g.ayrinti));
  fs.writeFileSync(path.join(RAPOR, '00-tamami.md'), [fark, ...raporlar, g.length ? '## Her öğretmende denenen kullanım testleri\n\n' + g.join('\n') : ''].join('\n'));
  if (!sec.length) fs.writeFileSync(path.join(CIKTI, 'tablo.csv'), Rapor.tablo(sonuc)); console.log('Rapor: ' + path.join(RAPOR, '00-tamami.md'));
})();
