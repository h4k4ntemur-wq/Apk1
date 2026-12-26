// Yorum: gezginin gördüklerine insan gözüyle bakan kurallar. Hiçbiri tek bir ekrana özel değildir.
// Her bulgu { kural, yer, alan, mesaj, ornek } döndürür. Kuralların dayandığı yöntemler README'de anlatılır.
const kucuk = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
const yalin = s => kucuk(s).replace(/[^\p{L}\p{N}]/gu, '');
const AYLAR = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
const duzey = s => { const m = /^(\d{1,2})\s*(?:\.\s*sınıf\b|[-\/ ]?\s*[A-ZÇĞİÖŞÜ]\b)/u.exec(String(s).trim()); return m ? +m[1] : 0; }, subeMi = s => /^\d{1,2}\s*[-\/ ]?\s*[A-ZÇĞİÖŞÜ]\b/u.test(s) && !/sınıf/.test(s);

// 1. Açılan liste: "Bu seçenekler birbirinden gerçekten farklı mı, sırası doğal mı, bana uygun mu?"
function listeYorumla(se, kademe, ekle, alan) {
  const l = se.filter(o => o.v !== '__baska').map(o => o.t), dolu = l.filter(Boolean);
  const gor = {}; dolu.forEach(x => (gor[yalin(x)] = gor[yalin(x)] || []).push(x));
  const ayni = Object.values(gor).filter(x => x.length > 1); if (ayni.length) ekle('liste-tekrar', 'Aynı seçenek birden çok kez yazıyor: ' + ayni.slice(0, 4).map(x => x.join(' = ')).join('; '));
  const sube = new Set(dolu.filter(subeMi).map(duzey)), karisik = dolu.filter(x => !subeMi(x) && sube.has(duzey(x))); if (karisik.length) ekle('liste-karisik', 'Aynı sınıf hem şube hem düzey olarak çıkıyor: ' + dolu.join(' | ').slice(0, 160));
  const bozuk = dolu.filter(x => BOZUK.test(x)); if (bozuk.length) ekle('liste-bozuk', 'Seçenekte bozuk yazı var: ' + bozuk.slice(0, 3).join(' | '));
  if (alan && /ders/i.test(alan) && !/zümre/i.test(alan) && dolu.some(x => /^(sınıf|özel eğitim|rehberlik)$/i.test(x))) ekle('liste-yabanci', 'Ders listesinde ders olmayan bir seçenek var: ' + dolu.join(' | ').slice(0, 120));
  if (se.length && !dolu.length) ekle('liste-bos', 'Liste boş açılıyor');
  const ay = dolu.map(x => AYLAR.indexOf(x)); if (ay.length > 2 && ay.every(n => n >= 0) && ay.some((n, i) => i && n < ay[i - 1])) ekle('liste-sira', 'Aylar okul yılı sırasında değil: ' + dolu.join(', '));
  const n = dolu.map(duzey); if (n.length > 1 && n.every(Boolean) && new Set(dolu.map(subeMi)).size === 1 && n.some((x, i) => i && x < n[i - 1])) ekle('liste-sira', 'Sınıflar küçükten büyüğe sıralı değil: ' + dolu.join(', '));
  if (kademe && n.some(x => x >= kademe[0] && x <= kademe[1])) { const dis = [...new Set(n.filter(x => x && (x < kademe[0] || x > kademe[1])))]; if (dis.length) ekle('liste-kademe', 'Öğretmenin kademesinde olmayan sınıflar çıkıyor: ' + dis.join(', ')); }
}
const BOZUK = /\bundefined\b|\bNaN\b|\bnull\b|\[object |Invalid Date|\$\{|\{[a-zçğıöşü]+\}|function ?\(|&(?:amp|lt|gt|quot|#\d+);|<\/?(?:b|i|br|p|div|span)\b/;
const GUN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// 2. Yazı: "Bunu müdüre bu hâliyle verir miyim?"
function yaziYorumla(satirlar, ekle, iki) {
  let onceki = '';
  satirlar.forEach(x => {
    const kes = m => { const i = x.indexOf(m); return x.slice(Math.max(0, i - 35), i + m.length + 35); };
    let m = BOZUK.exec(x); if (m) ekle('yazi-bozuk', 'Bozuk yazı: ' + kes(m[0]), kucuk(m[0]));
    if ((m = /(?<![\p{L}\p{N}])(\p{L}{3,}) \1(?![\p{L}\p{N}])/u.exec(x)) && !IKILEME.has(kucuk(m[1]))) ekle('yazi-ikikez', 'Aynı kelime art arda iki kez: ' + kes(m[0]), kucuk(m[0]));
    if ((m = /,\s*,|;\s*;|:\s*:|\(\s*\)|\(\s*,|,\s*\)|(?<!\.)\.\s\.(?!\s*\.)|,\s*\.(?!\.)|(?<=\p{L}) ,(?=\s)/u.exec(x))) ekle('yazi-isaret', 'Noktalama bozuk, araya girecek bilgi boş kalmış olabilir: ' + kes(m[0]), kucuk(m[0]));
    for (const t of x.matchAll(/\b(\d{2})\.(\d{2})\.(\d{4})\b/g)) if (+t[2] < 1 || +t[2] > 12 || +t[1] < 1 || +t[1] > GUN[t[2] - 1]) ekle('tarih-yok', 'Böyle bir tarih yok: ' + kes(t[0]), t[0]);
    for (const t of x.matchAll(/\b(\d{2})\.(\d{2})\.(\d{4})\s*[-–]\s*(\d{2})\.(\d{2})\.(\d{4})\b/g)) if (t[3] + t[2] + t[1] > t[6] + t[5] + t[4]) ekle('tarih-ters', 'Bitiş tarihi başlangıçtan önce: ' + t[0]);
    for (const t of x.matchAll(/(\p{L}{2,})[’'](n?[ıiuü]n|[ydt]?[ae]n?|[yn]?[ıiuü])(?!\p{L})/gu)) { const u = ekUyumu(t[1], t[2]); if (u) ekle('yazi-ek', 'Ek, kelimeye uymuyor: ' + kes(t[0]), t[0]); }
    if (!iki && x.length > 25 && x === onceki && !/^[\s|._…-]*$/.test(x) && !/\|\s*\|/.test(x)) ekle('satir-tekrar', 'Aynı satır alt alta iki kez: ' + x.slice(0, 110));
    onceki = x;
  });
}
const IKILEME = new Set('tek zaman sık yavaş ayrı adım kısa uzun güzel çeşit parça grup bol iyi yer sıra kat bir iki üç çok sınıf hafta hafif birer ikişer derin doğru ağır teker çifter kendi peş kapı renk gün adam şıp vah boğum küme dizi dilim avuç yudum mışıl kıpır çıtır şırıl fokur'.split(' '));
// Son sesli harf kalın/ince uyumu; söylenişi farklı olan kelimeler (kemal, hayal, saat, kontrol) atlanır
function ekUyumu(k, ek) { const s = [...kucuk(k)].filter(c => 'aıoueiöü'.includes(c)).pop(), e = [...ek].find(c => 'aıoueiöü'.includes(c)); if (!s || !e || k === k.toLocaleUpperCase('tr-TR') || /(?:al|âl|at|ol|ul|ûl|âk|ar)$/i.test(k) || /ein$|[wqx]|sch|ch/i.test(k)) return false; return 'aıou'.includes(s) !== 'aıou'.includes(e); }

// Seçeneğin adı aynen ya da kelimelerinin çoğuyla geçiyor mu ("il içi isteğe bağlı olarak" da sayılır)
const adiGecer = (m, t) => { const ad = t.replace(/ kulübü$/i, '').slice(0, 60); if (yalin(m).includes(yalin(ad))) return true; const k = kucuk(ad).split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 2); return k.length > 2 && k.filter(x => m.includes(x.slice(0, 6))).length >= k.length * 0.6; };

// 3. Seçimin sonucu: "Seçtiğim şey belgeye geçti mi, eskisi kaldı mı, öbür seçeneklerden biri niye farklı?"
function secimYorumla(r, ekleY) {
  const ilk = r.durumlar[0], grup = {}; r.durumlar.slice(1).forEach(d => { if (d.secim.k !== 'ders+sinif') (grup[d.secim.k + '#' + d.secim.n] = grup[d.secim.k + '#' + d.secim.n] || []).push(d); });
  const metin = d => d.belge ? kucuk(d.belge.m.join('\n')) : '';
  for (const g of Object.values(grup)) {
    const s = g[0].secim, ekle = (k, m) => ekleY(k, s.l, m), top = [...g], a0 = ilk.alanlar.find(a => a.k === s.k); if (a0 && a0.v && !/^✎/.test(a0.v) && ilk.belge && !s.n) top.push({ ...ilk, secim: { ...s, t: a0.v, v: a0.v === 'Seç' ? '' : a0.v } });
    const formYazi = d => JSON.stringify(d.alanlar.filter(a => a.k !== s.k));
    if (ilk.belge && top.every(d => metin(d) === metin(ilk) && formYazi(d) === formYazi(ilk))) { ekle('secim-etkisiz', 'Hangi seçenek seçilirse seçilsin belge de form da değişmiyor (' + top.length + ' seçenek)'); continue; }
    if (top.length < 4) continue;
    // Seçeneklerin çoğunun adı belgede geçiyor, birkaçınınki geçmiyorsa o birkaçı şüphelidir
    const yok = top.filter(d => d.belge && d.secim.v !== '' && !/bütün|tüm|hepsi|otomatik|diğer|boş bırak/i.test(d.secim.t) && !adiGecer(metin(d), d.secim.t)); if (yok.length && yok.length <= Math.max(1, top.length * 0.2)) ekle('secim-gecmedi', 'Öbür seçenekler belgeye yazılıyor, bu yazılmıyor: ' + yok.map(d => d.secim.t).slice(0, 5).join(' | '));
    // (imzadaki branş ve okul adı seçimle değişmez, onlara bakılmaz)
    // Açılıştaki seçeneğin adı, başka seçenek seçilince de her belgede kalıyorsa bir yer güncellenmiyordur
    if (a0 && a0.v && yalin(a0.v).length > 3 && !/^(sınıf|seç|tarih|✎.*)$/i.test(a0.v)) { const gecer = (d, x) => (' ' + metin(d).replace(/[^\n|]*öğretmeni(?=\s*(imza|\n|\||$))/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ').includes(' ' + kucuk(x).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '), bsk = top.filter(d => d.secim.t !== a0.v && !kucuk(d.secim.t).includes(kucuk(a0.v))), kal = bsk.filter(d => gecer(d, a0.v)), x2 = bsk[0] && bsk[0].secim.t;
      if (kal.length >= 3 && kal.length > bsk.length * 0.8 && x2 && bsk.filter(d => gecer(d, x2)).length <= bsk.length * 0.3) { const sat = kal[0].belge.m.find(m => kucuk(m).includes(kucuk(a0.v))) || '', i = kucuk(sat).indexOf(kucuk(a0.v)); ekle('eski-secim', kal[0].secim.t + ' seçilince de belgede "' + a0.v + '" yazıyor: ' + sat.slice(Math.max(0, i - 50), i + 60)); } }
    // Bir seçeneğin belgesi öbürlerine göre çok boşsa içerik eksiktir
    const boy = top.map(d => metin(d).length), orta = [...boy].sort((a, b) => a - b)[boy.length >> 1], kisa = top.filter((d, i) => boy[i] < orta * 0.45); if (kisa.length && kisa.length <= top.length * 0.3) ekle('secim-eksik', 'Bu seçenekte belge öbürlerine göre çok kısa: ' + kisa.map(d => d.secim.t + ' (' + metin(d).length + ' harf, ötekiler ' + orta + ')').slice(0, 4).join(' | '));
    // İki farklı seçenek birebir aynı belgeyi veriyorsa ayrım gerçek değildir
    const ayni = {}; top.forEach(d => (ayni[metin(d)] = ayni[metin(d)] || []).push(d.secim.t)); const es = Object.values(ayni).filter(x => x.length > 1); if (es.length && Object.keys(ayni).length > 1) ekle('secim-ayni', 'Farklı seçenekler birebir aynı belgeyi veriyor: ' + es.slice(0, 3).map(x => x.slice(0, 4).join(' = ')).join('; '));
  }
  // Bir seçeneği denedikten sonra ilkine dönünce her şey ilk hâline dönmeli
  // (ders değişince o derste olmayan sınıfın değişmesi doğaldır)
  r.donus.filter(d => !(d.k === 'ders' && d.degisen.some(x => /^Sınıf/.test(x)))).forEach(d => ekleY('geri-donmuyor', d.l, 'Başka seçeneğe bakıp "' + d.ilk + '" seçeneğine dönünce ilk hâline dönmüyor: ' + (d.degisen.concat(d.fb).slice(0, 2).join('; ') || 'belge değişmiş')));
  // Ders ve sınıf: belgede seçilen dersin adı olmalı, listedeki başka ders ya da başka sınıf kalmamalı
  if (IKI(r)) return; // iki sınıfı birden yazan form (birleştirilmiş sınıf)
  const dersler = [...new Set(r.durumlar.map(d => d.secim && d.secim.ders).filter(Boolean))];
  r.durumlar.filter(d => d.secim && d.secim.k === 'ders+sinif' && d.belge).forEach(d => {
    const t = metin(d), { ders, sinif } = d.secim, bas = kucuk(d.belge.m.slice(0, 12).filter(x => /^ders\b/i.test(x) || !/\|/.test(x) && x === x.toLocaleUpperCase('tr-TR') && !/(OKULU|LİSESİ|MERKEZİ)$/.test(x.trim())).join('\n') + '\n' + d.belge.ad), n = duzey(sinif);
    const kalan = dersler.filter(x => x !== ders && x !== 'Sınıf' && !kucuk(ders).includes(kucuk(x)) && bas.includes(kucuk(x)) && !kucuk(x).includes(kucuk(ders))); if (kalan.length) ekleY('eski-ders', 'Ders', ders + ' seçilince belgenin başında ' + kalan.join(', ') + ' yazıyor');
    if (n) { const bs = [...bas.matchAll(/(?<![\d.])(\d{1,2})\. ?sınıf/g)].map(m => +m[1]).filter(x => x !== n); if (bs.length) ekleY('eski-sinif', 'Sınıf', sinif + ' seçilince belgenin başında ' + [...new Set(bs)].join(', ') + '. sınıf yazıyor');
      const kod = [...d.belge.m.join('\n').matchAll(/(?<![\p{L}\d.])(?:[A-ZÇĞİÖŞÜ]\.[A-ZÇĞİÖŞÜ]\.(?=\d+\.\d)|[A-ZÇĞİÖŞÜ]{2,6}\.(?=\d+\.\d+\.\d))(\d{1,2})\./gu)].filter(m => !/^\d\d\.\d\d\./.test(m[0])).map(m => +m[1]), yanlis = kod.filter(x => x !== n); if (kod.length > 3 && yanlis.length > kod.length / 2) ekleY('yanlis-duzey', 'Ders ve sınıf', ders + ' ' + sinif + ' seçilince öğrenme çıktılarının çoğu ' + [...new Set(yanlis)].slice(0, 3).join(', ') + '. sınıfın'); }
  });
}

const IKI = r => r.durumlar[0].alanlar.some(a => /2$/.test(a.k) && /sınıf/i.test(a.l));
module.exports = function yorumla(r, bilgi) {
  const B = new Map(), ekleY = (kural, alan, mesaj, secim, iz) => { iz = iz == null ? mesaj.replace(/\d+/g, '#').slice(0, 60) : iz; const a = [kural, alan, iz].join('|'); if (!B.has(a)) B.set(a, { kural, yer: r.id, form: r.ad, alan, mesaj, secim, iz }); };
  if (r.acilmadi) { ekleY('acilmadi', '', 'Form açılmıyor'); return [...B.values()]; }
  r.listeler.forEach(({ secim, l }) => l.forEach(s => listeYorumla(s.se, s.k === 'sinif' ? bilgi.kademe : null, (k, m) => ekleY(k, s.l, m, secim && secim.t, k), s.l)));
  r.durumlar.forEach(d => { const st = d.secim ? d.secim.l + ' = ' + d.secim.t : 'ilk açılış';
    if (!d.belge) return ekleY('onizleme-yok', d.secim ? d.secim.l : '', 'Önizleme açılmadı', st);
    yaziYorumla(d.belge.m, (k, m, iz) => ekleY(k, '', m, st, iz), IKI(r)); if (BOZUK.test(d.belge.ad)) ekleY('yazi-bozuk', 'Belge adı', d.belge.ad, st);
    d.alanlar.forEach(a => { if (a.gizli) ekleY('liste-deger-farkli', a.l, 'Listede "' + a.v + '" görünüyor ama form "' + a.gizli + '" olarak hazırlanıyor', st, ''); if (a.secim && !a.v) ekleY('secili-bos', a.l, 'Listede hiçbir şey seçili değil, alan boş görünüyor', st); if (BOZUK.test(a.v + '\n' + a.madde)) ekleY('form-bozuk', a.l, 'Alanda bozuk yazı: ' + (BOZUK.exec(a.v + '\n' + a.madde) || [])[0], st); }); });
  if (r.kayip.length) ekleY('duzenle-kayip', '', 'Önizlemeden "Düzenle" ile dönünce seçilenler siliniyor (' + r.kayip.length + ' denemede): ' + r.kayip[0].kayip.slice(0, 3).join('; '));
  secimYorumla(r, (k, a, m) => ekleY(k, a, m));
  return [...B.values()];
};
Object.assign(module.exports, { listeYorumla, yaziYorumla });
