// Uygulamadaki bütün yıllık planların Word dosyasını üretir ve gerçekten açılabilir mi diye bakar.
// Kullanım: node plan-word.js [ders adının bir parçası]   (yaklaşık 1 dakika). XML bozuksa ya da LibreOffice açamıyorsa plan yazılır.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), R = require('./robot'), profiller = require('./profiller');
module.exports = async (tarayici, suz = '') => {
  const { p, ctx } = await R.ac(tarayici, '2026-10-14T10:00:00'), y = [], K = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-word-')); let n = 0;
  try { await R.profilDoldur(p, profiller.find(x => x.id === 'bilisim-ortaokul'));
    const L = (await p.evaluate(() => Object.entries(MEB_PLAN_LISTE).flatMap(([d, s]) => Object.keys(s).map(g => ({ d, g }))))).filter(x => x.d.includes(suz));
    for (let i = 0; i < L.length; i += 15) {
      const S = await p.evaluate(l => new Promise(r => App.topluHazirla(l.map(x => ({ sablon: 'yillik-plan', degerler: App.degerlerDoldur('yillik-plan', { ders: x.d, sinif: /^\d+$/.test(x.g) ? x.g + '. sınıf' : x.g }) })), P => r(P.map(x => Docx.toBase64(Docx.make(x.bl)))))), L.slice(i, i + 15));
      if (S.length !== Math.min(15, L.length - i)) y.push(L[i].d + ' ve sonrası: ' + (Math.min(15, L.length - i) - S.length) + ' plan üretilemedi');
      S.forEach((b, j) => { const x = L[i + j], f = path.join(K, String(n++).padStart(4, '0') + '.docx'), ad = x.d + ' ' + x.g; fs.writeFileSync(f, Buffer.from(b, 'base64')); x.f = f;
        const xml = execFileSync('unzip', ['-p', f, 'word/document.xml'], { maxBuffer: 1e8 }).toString('utf8'), m = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.exec(xml);
        if (m) y.push(ad + ': Word dosyası bozuk, geçersiz karakter U+' + m[0].charCodeAt(0).toString(16).padStart(4, '0')); if (xml.length < 9000) y.push(ad + ': plan neredeyse boş'); }); }
    await ctx.close();
    // Dört LibreOffice yan yana, her biri kendi ayar klasörüyle
    const F = L.filter(x => x.f).map(x => x.f), kac = 4; await Promise.all([...Array(kac).keys()].map(k => new Promise(r => { const d = F.filter((_, i) => i % kac === k); if (!d.length) return r(); require('child_process').execFile('soffice', ['-env:UserInstallation=file://' + K + '/ayar' + k, '--headless', '--convert-to', 'txt:Text', '--outdir', path.join(K, 'txt'), ...d], { timeout: 280000 }, () => r()); })));
    L.filter(x => x.f && !fs.existsSync(path.join(K, 'txt', path.basename(x.f).replace('.docx', '.txt')))).forEach(x => y.push(x.d + ' ' + x.g + ': Word dosyası açılmıyor'));
  } finally { fs.rmSync(K, { recursive: true, force: true }); } return { n, sorun: y };
};
if (require.main === module) (async () => { const t = await R.baslat(), t0 = Date.now(), r = await module.exports(t, process.argv[2] || ''); await t.close(); r.sorun.forEach(x => console.log('✗ ' + x)); console.log(r.n + ' planın Word dosyası denendi, ' + r.sorun.length + ' sorun, ' + Math.round((Date.now() - t0) / 1000) + ' sn'); process.exit(r.sorun.length ? 1 : 0); })();
