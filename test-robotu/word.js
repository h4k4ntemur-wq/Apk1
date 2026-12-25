// İnen Word dosyasının içini okur ve önizlemeyle satır satır karşılaştırır.
const fs = require('fs'), zlib = require('zlib');

// .docx bir zip dosyasıdır; içinden tek bir dosyanın metnini çıkarır
function zipOku(b, ad) {
  let son = b.length - 22; while (son >= 0 && b.readUInt32LE(son) !== 0x06054b50) son--;
  if (son < 0) throw new Error('Word dosyası bozuk (zip sonu yok)');
  let k = b.readUInt32LE(son + 16);
  for (let n = b.readUInt16LE(son + 10); n > 0; n--) {
    const boy = b.readUInt32LE(k + 20), adBoy = b.readUInt16LE(k + 28), yer = b.readUInt32LE(k + 42);
    if (b.toString('utf8', k + 46, k + 46 + adBoy) === ad) {
      const bas = yer + 30 + b.readUInt16LE(yer + 26) + b.readUInt16LE(yer + 28), veri = b.subarray(bas, bas + boy);
      return (b.readUInt16LE(k + 10) === 8 ? zlib.inflateRawSync(veri) : veri).toString('utf8');
    }
    k += 46 + adBoy + b.readUInt16LE(k + 30) + b.readUInt16LE(k + 32);
  }
  throw new Error('Word dosyasında ' + ad + ' yok');
}

const coz = s => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const paragraf = x => coz([...x.matchAll(/<w:br\s*\/>|<w:tab\s*\/>|<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map(m => m[1] === undefined ? '\n' : m[1]).join(''));
const duz = s => s.replace(/\s+/g, ' ').trim();

// Her paragraf ve her tablo satırı bir birim: "hücre | hücre | hücre"
function wordOku(kaynak) {
  const govde = zipOku(Buffer.isBuffer(kaynak) ? kaynak : fs.readFileSync(kaynak), 'word/document.xml');
  return [...govde.matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>|<w:p[ >][\s\S]*?<\/w:p>/g)].map(m => m[0].startsWith('<w:tr')
    ? [...m[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map(c => duz(paragraf(c[0]))).join(' | ') : duz(paragraf(m[0]))).filter(x => /[^\s|]/.test(x));
}

// Önizlemedeki aynı birimler. secici: '#sayfa' ya da toplu dosyada '.toplu .sayfa'
const onizlemeOku = (p, secici = '#sayfa') => p.$$eval(secici, l => {
  const m = e => { const k = e.cloneNode(true); k.querySelectorAll('br').forEach(b => b.replaceWith('\n')); return k.textContent.replace(/\s+/g, ' ').trim(); };
  return l.flatMap(s => [...s.children].flatMap(e => e.tagName === 'TABLE' ? [...e.rows].map(r => [...r.cells].map(m).join(' | ')) : [m(e)])).filter(x => /[^\s|]/.test(x));
});

// Fark yoksa '' döndürür. Sıra da önemlidir.
function karsilastir(onizleme, word) {
  if (!onizleme.length) return 'Önizleme boş, karşılaştırılamadı';
  const say = l => l.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const fazla = (a, b) => { const m = say(b); return a.filter(x => { const n = m.get(x) || 0; if (n) m.set(x, n - 1); return !n; }); };
  const kisa = l => l.slice(0, 2).map(x => '“' + x.slice(0, 70) + '”').join(', '), eksik = fazla(onizleme, word), ek = fazla(word, onizleme), y = [];
  if (eksik.length) y.push('Önizlemedeki ' + eksik.length + ' satır Word’de yok ya da farklı: ' + kisa(eksik));
  if (ek.length) y.push('Word’de önizlemede olmayan ' + ek.length + ' satır var: ' + kisa(ek));
  if (!y.length) { const n = onizleme.findIndex((x, i) => x !== word[i]); if (n >= 0) y.push('Word’de satırların sırası önizlemeden farklı, ilk fark: “' + onizleme[n].slice(0, 70) + '”'); }
  return y.join('; ');
}
module.exports = { wordOku, onizlemeOku, karsilastir };
