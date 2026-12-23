/* Öğretmen Dosyası: profile göre olması gereken evrakları listeler, Belgelerim'deki kayıtlardan hazır olanları
   otomatik işaretler, eksikleri asistanla tek tek hazırlatır; kapak ve içindekiler sayfası üretir. */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  App.ekranlar = App.ekranlar || {};
  var E = App.ekranlar, Y = Sablonlar.yardimci;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return App.esc(s); }
  function duz(s) { return String(s || '').normalize('NFC').toLocaleLowerCase('tr-TR'); }

  // Eğitim yılı içindeki ay sırası: Eylül = 0 ... Haziran = 9 (yaz ayları yıl sonu sayılır)
  function ayIdx() { var m = new Date().getMonth(); return m >= 8 ? m - 8 : m <= 5 ? m + 4 : 9; }
  var AY_AD = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];

  function belgeler(id) { return App.belgeler().filter(function (b) { return b.sablon === id; }); }
  function dersEs(d) { return App.dersEslestir ? App.dersEslestir(d) : d; }

  // Dosyada olması gereken evraklar. a: ad, s: şablon, on: asistana önceden verilecek değerler,
  // bul: hazır mı (kayıtlı belge), ay: bu evrakın zamanı (eğitim yılı ayı), git: şablon yerine sayfa
  function evraklar() {
    var p = App.profil() || {}, out = [], lise = Y.kademeLise(p), ilk = Y.kademeKucuk(p);
    var ek = function (grup, x) { x.grup = grup; out.push(x); };
    var kayitVar = function (id, f) { return function () { return belgeler(id).filter(f || function () { return true; })[0] || null; }; };
    ek('Temel', { k: 'program', a: 'Ders programı', git: '#/program', bul: function () { var d = App.oku('oe_program', null); return d && d.hucre && Object.keys(d.hucre).some(function (k) { return String(d.hucre[k] || '').trim(); }) ? { guncel: null } : null; } });
    var dersler = App.benimDerslerim ? App.benimDerslerim() : [];
    if (!dersler.length) dersler = [p.brans || 'Dersim'];
    dersler.forEach(function (d) {
      ek('Temel', { k: 'yillik:' + d, a: 'Yıllık plan: ' + d, s: 'yillik-plan', on: { ders: d }, bul: kayitVar('yillik-plan', function (b) { return duz(dersEs(b.degerler.ders)) === duz(d); }) });
    });
    [['Sene başı', 0], ['2. dönem başı', 5], ['Sene sonu', 9]].forEach(function (x) {
      ek('Toplantılar', { k: 'zumre:' + x[0], a: 'Zümre tutanağı: ' + x[0], s: 'zumre', on: { donem: x[0] }, ay: x[1], bul: kayitVar('zumre', function (b) { return b.degerler.donem === x[0]; }) });
    });
    (lise ? [['1. dönem (Kasım)', 2], ['2. dönem (Nisan)', 7]] : [['1. dönem (Ekim)', 1], ['2. dönem (Şubat)', 5], ['Ders yılı sonu (Haziran)', 9]]).forEach(function (x) {
      ek('Toplantılar', { k: 'sok:' + x[0], a: 'ŞÖK tutanağı: ' + x[0], s: 'sok', on: { donem: x[0] }, ay: x[1], bul: kayitVar('sok', function (b) { return b.degerler.donem === x[0]; }) });
    });
    var rehber = String(p.rehberSinif || '').trim() || ilk;
    if (rehber) {
      [['1. dönem', 1], ['2. dönem', 5]].forEach(function (x) {
        ek('Sınıf rehberliği', { k: 'veli:' + x[0], a: 'Veli toplantısı tutanağı: ' + x[0], s: 'veli-toplanti', on: { donem: x[0] }, ay: x[1], bul: kayitVar('veli-toplanti', function (b) { return b.degerler.donem === x[0]; }) });
      });
      ek('Sınıf rehberliği', { k: 'veliKatilim', a: 'Veli toplantısı katılım listesi', s: 'veli-katilim', ay: 1, bul: kayitVar('veli-katilim') });
      ek('Sınıf rehberliği', { k: 'rehPlan', a: 'Sınıf rehberlik yıllık çalışma planı', s: 'rehberlik-plan', bul: kayitVar('rehberlik-plan') });
      ek('Sınıf rehberliği', { k: 'risk', a: 'Sınıf risk haritası', s: 'risk-haritasi', ay: 1, bul: kayitVar('risk-haritasi') });
      ek('Sınıf rehberliği', { k: 'degerYillik', a: 'Değerler eğitimi yıllık planı', s: 'deger-yillik', bul: kayitVar('deger-yillik') });
      ek('Sınıf rehberliği', { k: 'rehRapor', a: 'Sınıf rehberlik yıl sonu raporu', s: 'rehberlik-rapor', ay: 9, bul: kayitVar('rehberlik-rapor') });
    }
    ek('Etkinlikler', { k: 'kulupPlan', a: 'Kulüp yıllık çalışma planı', s: 'kulup-plan', bul: kayitVar('kulup-plan') });
    ek('Etkinlikler', { k: 'kulupListe', a: 'Kulüp öğrenci listesi ve yönetim kurulu', s: 'kulup-liste', bul: kayitVar('kulup-liste') });
    ek('Etkinlikler', { k: 'kulupRapor', a: 'Kulüp yıl sonu raporu', s: 'kulup-rapor', ay: 9, bul: kayitVar('kulup-rapor') });
    ek('Etkinlikler', { k: 'belirliGun', a: 'Belirli gün ve haftalar evrakı', s: 'belirli-gun', bul: kayitVar('belirli-gun') });
    ek('Etkinlikler', { k: 'sosyal', a: 'Sosyal etkinlik planı', s: 'sosyal-etkinlik', bul: kayitVar('sosyal-etkinlik') });
    if (ilk) ek('Duruma göre', { k: 'iyep', a: 'İYEP tema ve günlük ders planı (İYEP sınıfı varsa)', s: 'iyep-ders-plan', bul: kayitVar('iyep-ders-plan') });
    ek('Duruma göre', { k: 'bep', a: 'BEP planı (kaynaştırma öğrencisi varsa)', s: 'bep-plan', bul: kayitVar('bep-plan') });
    if (!ilk) ek('Duruma göre', { k: 'dyk', a: 'DYK planı (kurs veriyorsan)', s: 'dyk-plan', bul: kayitVar('dyk-plan') });
    ek('Duruma göre', { k: 'egzersiz', a: 'Egzersiz çalışma planı (egzersiz veriyorsan)', s: 'egzersiz-plan', bul: kayitVar('egzersiz-plan') });
    // Kapak en son: içindekiler o anki durumu yazar
    ek('Son adım', { k: 'kapak', a: 'Kapak ve içindekiler', s: 'ogretmen-dosyasi', bul: kayitVar('ogretmen-dosyasi') });
    return out;
  }
  // Durum: hazir (kayıtlı belge ya da "elimde var"), gerekmez, zamani (henüz zamanı gelmedi), eksik
  function durumu(x, isaret) {
    var b = x.bul(), m = isaret[x.k];
    if (b) return { d: 'hazir', not: b.guncel ? 'Belgelerim · ' + Y.tarih(new Date(b.guncel).toISOString().slice(0, 10)) : 'Hazır' };
    if (m === 'var') return { d: 'hazir', not: 'Elimde var (işaretledin)' };
    if (m === 'yok') return { d: 'gerekmez', not: 'Gerekmiyor (işaretledin)' };
    if (x.ay != null && x.ay > ayIdx()) return { d: 'zamani', not: AY_AD[x.ay] + ' ayında hazırlanır' };
    return { d: 'eksik', not: 'Eksik' };
  }
  App.dosyaDurumu = function () {
    var isaret = App.oku('oe_dosya', {}), l = evraklar();
    return l.map(function (x) { var d = durumu(x, isaret); return { x: x, d: d }; });
  };

  // Asistanı belirli bir evrakla başlatır; bitince dosyaya dönüş düğmesi çıkar
  function hazirla(x) {
    if (x.git && !x.s) return App.git(x.git);
    window.__shHedef = { id: 's:' + x.s, on: x.on || null, dosya: true };
    App.git('#/asistan');
  }

  E.dosya = function () {
    App.ust('Öğretmen Dosyası', true);
    var isaret = App.oku('oe_dosya', {}), liste = App.dosyaDurumu();
    var say = function (d) { return liste.filter(function (o) { return o.d.d === d; }).length; };
    var hazir = say('hazir'), eksik = say('eksik'), zaman = say('zamani'), toplam = liste.length - say('gerekmez');
    var yuzde = toplam ? Math.round(hazir * 100 / toplam) : 0;
    var IK = { hazir: '✓', eksik: '○', zamani: '◷', gerekmez: '–' };
    var gruplar = [];
    liste.forEach(function (o) { if (gruplar.indexOf(o.x.grup) < 0) gruplar.push(o.x.grup); });
    var html = '<div class="kart dosya-ozet"><div class="dosya-sayi"><b>' + hazir + '/' + toplam + '</b><span>evrak hazır</span></div>' +
      '<div class="dosya-cubuk"><i style="width:' + yuzde + '%"></i></div>' +
      '<p>' + (eksik ? eksik + ' evrak eksik' : 'Şu an eksik evrak yok') + (zaman ? ', ' + zaman + ' evrakın zamanı henüz gelmedi.' : '.') + '</p>' +
      (eksik ? '<button class="birincil genis" id="dosyaSiradaki">Sıradaki eksiği hazırla</button>' : '') + '</div>';
    gruplar.forEach(function (g) {
      html += '<div class="bolum">' + esc(g) + '</div><div class="liste dosya-liste">' + liste.map(function (o, i) {
        if (o.x.grup !== g) return '';
        return '<div class="satir dosya-satir d-' + o.d.d + '"><button class="dosya-ik" data-isaret="' + i + '" aria-label="Durumu değiştir">' + IK[o.d.d] + '</button>' +
          '<span class="ad">' + esc(o.x.a) + '<small>' + esc(o.d.not) + '</small></span>' +
          (o.d.d === 'hazir' && !o.x.bul() ? '' : '<button class="kucuk" data-hazirla="' + i + '">' + (o.d.d === 'hazir' ? (o.x.git ? 'Düzenle' : 'Yenile') : 'Hazırla') + '</button>') + '</div>';
      }).join('') + '</div>';
    });
    html += '<p class="ipucu">Hazır olanlar Belgelerim’deki kayıtlarından otomatik işaretlenir. Basılı olarak elinde olan ya da sana gerekmeyen bir evrakın solundaki işarete dokunarak “Elimde var” veya “Gerekmiyor” yapabilirsin.</p>';
    $('#icerik').innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll('[data-hazirla]'), function (b) { b.onclick = function () { hazirla(liste[+b.getAttribute('data-hazirla')].x); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-isaret]'), function (b) {
      b.onclick = function () {
        var o = liste[+b.getAttribute('data-isaret')], k = o.x.k;
        if (o.x.bul()) return App.bildir('Bu evrak Belgelerim’de kayıtlı');
        isaret[k] = !isaret[k] ? 'var' : isaret[k] === 'var' ? 'yok' : undefined;
        if (!isaret[k]) delete isaret[k];
        App.yaz('oe_dosya', isaret); E.dosya();
      };
    });
    if ($('#dosyaSiradaki')) $('#dosyaSiradaki').onclick = function () {
      var ek = liste.filter(function (o) { return o.d.d === 'eksik'; }), s = ek.filter(function (o) { return o.x.grup !== 'Duruma göre'; })[0] || ek[0]; if (s) hazirla(s.x);
    };
  };

  // Kapak ve içindekiler: dosyanın en önüne konacak sayfa
  Sablonlar.ekle({
    id: 'ogretmen-dosyasi', kat: 'Takvim ve Diğer', ad: 'Öğretmen Dosyası Kapağı ve İçindekiler',
    acik: 'Öğretmen dosyasının kapak sayfası ve evrak listesi (içindekiler). Liste, Öğretmen Dosyası ekranındaki durumdan gelir.',
    alanlar: [
      { k: 'baslik', l: 'Dosya başlığı', tip: 'yazi', v: 'ÖĞRETMEN DOSYASI' },
      { k: 'durumGoster', l: 'İçindekilerde durum sütunu', tip: 'secim', se: ['Hayır, sadece liste', 'Evet, yazsın'], v: 'Hayır, sadece liste' },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: Y.bugun }
    ],
    olustur: function (v, p) {
      var l = (App.dosyaDurumu ? App.dosyaDurumu() : []).filter(function (o) { return o.x.k !== 'kapak' && o.d.d !== 'gerekmez'; });
      var goster = v.durumGoster === 'Evet, yazsın', rows = [goster ? ['S.No', 'Evrak', 'Durum'] : ['S.No', 'Evrak']];
      l.forEach(function (o, i) { var r = [String(i + 1), o.x.a]; if (goster) r.push(o.d.d === 'hazir' ? 'Var' : o.d.d === 'zamani' ? 'Zamanı gelmedi' : 'Eksik'); rows.push(r); });
      var sinif = Y.siniflar(p).join(', ');
      return [
        { t: 'bosluk' },
        { t: 'baslik', m: Y.bos(p.egitimYili, '20...-20...') + ' EĞİTİM-ÖĞRETİM YILI\n' + Y.U(Y.bos(p.okul, 'OKUL ADI')) + '\n\n' + Y.U(v.baslik || 'ÖĞRETMEN DOSYASI') },
        { t: 'bosluk' },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [['Adı Soyadı', Y.bos(p.ogretmen)], ['Branşı', Y.bos(p.brans)], ['Sınıfları', Y.bos(sinif)], ['Rehber öğretmeni olduğu sınıf', Y.bos(p.rehberSinif, '-')], ['Okul müdürü', Y.bos(p.mudur)]] },
        { t: 'bas2', m: 'İÇİNDEKİLER' },
        { t: 'tablo', bas: true, g: goster ? [10, 65, 25] : [10, 90], s: rows }
      ];
    }
  });
})();
