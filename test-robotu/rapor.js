// Profil bitince yazılan kısa rapor. Aynı sorun önceki profilde yazıldıysa tekrar edilmez, yalnız sayısı verilir.
// bilinen.json: son tam denemede görülen sorunlar. Uygulama güncellenince "düzelen" ve "yeni çıkan" buradan bulunur.
const fs = require('fs'), path = require('path');
const BILINEN = path.join(__dirname, 'bilinen.json');
// Tarih, sınıf, sayı ve tırnak içindeki örnek değişse de aynı sorun aynı kalıba düşer
const kalip = (b, x) => (b.s || b.k) + ' | ' + x[1].replace(/“[^”]*”/g, '“…”').replace(/: .*$/s, '').replace(/\([^)]*\)/g, '').replace(/\d[\d.\/]*(\/\p{L}+)?/gu, 'N').replace(/ [NŞ]\. dönem/g, '').replace(/okulların kapalı olduğu .* içinde/, 'okulların kapalı olduğu güne denk geliyor').replace(/\s+/g, ' ').trim();
const COZUM = [
  [/toplantısı .* tarihli çıktı/, 'Dönem seçilince o döneme uygun toplantı tarihi önerilsin.'],
  [/kademesinde olmayan sınıflar/, 'Sınıf sorusunda yalnız profildeki sınıflar çıksın.'],
  [/ŞÖK’te şubenin/, 'Şubenin öğretmenleri bir kez girilsin, her ŞÖK tutanağına oradan gelsin.'],
  [/Tek kişilik zümre/, 'Zümrede tek öğretmen varsa toplantının idareciyle yapıldığı yazsın.'],
  [/sayfa çıkıyor/, 'İlk seçenek basılabilir kısa plan olsun.'],
  [/bütün çıktıları/, 'Günlük planda “bu derste hangi çıktı?” diye sorulsun.'],
  [/okulların kapalı|hafta sonuna|resmî tatil/, 'Tatile denk gelen tarihte uyarı ve en yakın okul günü önerisi çıksın.'],
  [/ders yılı bittikten/, 'Plan son okul gününde bitecek şekilde dağıtılsın.'],
  [/Kademeye uymayan/, 'Bu evrakın metni kademeye göre ayrılsın.'],
  [/noktalı boşluk/, 'İndirmeden önce boş kalan yerler tek listede sorulsun.'],
  [/seçenek yok/, 'Eksik seçenek listeye eklensin, bulunamayınca başka sınıfın evrakı verilmesin.'],
  [/doğru evrak çıkmadı|bulamadım/, 'Öğretmenin kullandığı gündelik ad aramaya eklensin.'],
  [/raporu çıkıyor/, 'Rapor tarihi etkinlik gününden önce olamasın.'],
  [/tablo başlığı karışmış|hafta boş|MEB planı gelmedi/, 'Bu dersin plan metni kaynağından yeniden alınsın.'],
  [/sayfasına gönderdi/, 'Asistan sayfaya göndermek yerine soruları kendisi sorsun.']
];
const UZAYAN = /^(liste|uzun)$/, uzayanMi = x => UZAYAN.test(x[0]) || /sayfasına gönderdi/.test(x[1]);

function topla(s) { // kalıp -> { ornek, tur, belgeler, uzayan }
  const m = new Map();
  s.belgeler.forEach(b => b.sorunlar.forEach(x => { const k = kalip(b, x), v = m.get(k) || { ornek: x[1], belgeler: [], uzayan: uzayanMi(x), tur: x[0] }; v.belgeler.push(b.ad); m.set(k, v); }));
  return m;
}
const say = (s, d) => s.belgeler.filter(b => b.durum === d).length;

// gorulen: { sorun: Map(kalıp -> ilk görülen profil), yok: Set(eksik evrak) }
function profilRaporu(s, gorulen) {
  const m = topla(s), yeni = [], eski = [];
  m.forEach((v, k) => { (gorulen.sorun.has(k) ? eski : yeni).push(v); if (!gorulen.sorun.has(k)) gorulen.sorun.set(k, s.id); });
  const satir = v => '- ' + v.ornek + '  _(' + [...new Set(v.belgeler)].slice(0, 3).join(', ') + (new Set(v.belgeler).size > 3 ? ' ve ' + (new Set(v.belgeler).size - 3) + ' evrak daha' : '') + ')_';
  const yok = s.belgeler.filter(b => b.durum === 'uygulamada yok').map(b => b.ad), yeniYok = yok.filter(a => !gorulen.yok.has(a)); yok.forEach(a => gorulen.yok.add(a));
  const soru = s.belgeler.reduce((t, b) => t + ((b.asistan || {}).soru || 0), 0), dokunma = s.belgeler.reduce((t, b) => t + ((b.asistan || {}).dokunma || 0), 0);
  const cozum = [...new Set(yeni.map(v => (COZUM.find(c => c[0].test(v.ornek)) || [])[1]).filter(Boolean))], takilan = s.belgeler.filter(b => /takıldı|hazırlanamadı|bulunamadı/.test(b.durum));
  const L = (b, l, bos) => ['### ' + b, ...(l.length ? l : ['- ' + bos]), ''];
  return ['## ' + s.baslik, '',
    '**Yapılan testler:** ' + s.tarih.slice(0, 10).split('-').reverse().join('.') + ' gününde ' + s.belgeler.length + ' evrak ihtiyacı denendi. ' + say(s, 'hazır') + ' belge hazırlandı, ' + say(s, 'açıldı') + ' sayfa açıldı, ' + yok.length + ' evrak uygulamada yok' + (takilan.length ? ', ' + takilan.length + ' evrakta takıldı' : '') + '. Hepsi için ' + soru + ' soru ve ' + dokunma + ' dokunma gerekti.', '',
    ...L('1. Uzayan işler', yeni.filter(v => v.uzayan).map(satir), 'Yeni bir şey yok.'),
    ...L('2. Hatalar', yeni.filter(v => !v.uzayan).map(satir), 'Yeni hata yok.'),
    ...L('3. Çözüm önerileri', cozum.map(c => '- ' + c), 'Önceki profillerdeki öneriler geçerli.'),
    ...L('4. Eksik içerikler', yeniYok.map(a => '- ' + a), 'Yeni eksik yok.'),
    eski.length ? 'Önceki profillerde yazılan ' + eski.length + ' sorun burada da var, tekrar yazılmadı.\n' : ''].join('\n');
}

// Son denemeyle karşılaştırma. Yalnız bu denemede çalışan profiller karşılaştırılır.
function karsilastir(sonuc, kaydet) {
  const simdi = {}; sonuc.profiller.forEach(s => { simdi[s.id] = [...topla(s).entries()].map(([k, v]) => [k, v.ornek]); });
  const genel = (sonuc.genel || []).filter(g => !g.gecti).map(g => [g.ad, g.ad]); if (sonuc.genel) simdi._genel = genel;
  const once = fs.existsSync(BILINEN) ? JSON.parse(fs.readFileSync(BILINEN, 'utf8')) : null, duzelen = [], cikan = [];
  if (once) Object.keys(simdi).forEach(id => { if (!once[id]) return; const a = new Map(once[id]), b = new Map(simdi[id]);
    a.forEach((o, k) => { if (process.env.HIZLI && /sayfa çıkıyor|Word dosyası/.test(o)) return; if (!b.has(k)) duzelen.push([id, o]); }); b.forEach((o, k) => { if (!a.has(k)) cikan.push([id, o]); }); });
  if (kaydet || !once) fs.writeFileSync(BILINEN, JSON.stringify({ ...(once || {}), ...simdi }, null, 1));
  const yaz = l => { const g = new Map(); l.forEach(([id, o]) => g.set(o, [...(g.get(o) || []), id])); return [...g].map(([o, ids]) => '- ' + o + '  _(' + ids.join(', ') + ')_'); };
  return once ? ['# Son denemeye göre', '', '## Düzelenler: ' + duzelen.length, ...yaz(duzelen), '', '## Yeni çıkanlar: ' + cikan.length, ...yaz(cikan), ''].join('\n') : '# İlk deneme, karşılaştırılacak kayıt yoktu.\n';
}

function tablo(sonuc) { // Excel / Google E-Tablolar için
  const h = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', S = [['Profil', 'Senaryo tarihi', 'Grup', 'Evrak', 'Neden gerekli', 'Durum', 'Word sayfası', 'Soru', 'Dokunma', 'Sorunlar']];
  sonuc.profiller.forEach(s => s.belgeler.forEach(b => S.push([s.baslik, s.tarih.slice(0, 10), b.grup, b.ad, b.neden, b.durum, (b.word || {}).sayfa, (b.asistan || {}).soru, (b.asistan || {}).dokunma, b.sorunlar.map(x => x[1]).join(' • ')])));
  return '\ufeff' + S.map(r => r.map(h).join(',')).join('\r\n');
}
module.exports = { profilRaporu, karsilastir, tablo, topla, kalip };
