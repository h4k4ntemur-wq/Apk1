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
  // "Seçmeli Matematik" kendi dersidir: plan eşlemesi "Matematik"e bağlasa da dosyada ayrı başlık kalır
  function dersEs(d) { if (/^seçmeli /i.test(String(d || '').trim())) return String(d).trim(); return App.dersEslestir ? App.dersEslestir(d) : d; }

  var GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
  function programBloklari() {
    var d = App.oku('oe_program', null), P = App.profil() || {}; if (!d) return null;
    var rows = [['Saat'].concat(GUNLER)];
    for (var s = 0; s < (d.saat || 8); s++) rows.push([(s + 1) + '. ders\n' + ((d.saatler || [])[s] || '')].concat(GUNLER.map(function (g, gi) { return (d.hucre || {})[gi + '-' + s] || ''; })));
    return [{ t: 'baslik', m: Y.ustBaslik(P, (P.ogretmen || '') + ' haftalık ders programı') }, { t: 'tablo', bas: true, ortala: true, s: rows }];
  }
  // Dosyada olması gereken evraklar. a: ad, s: şablon, on: asistana önceden verilecek değerler,
  // bul: hazır mı (kayıtlı belge), ay: bu evrakın zamanı (eğitim yılı ayı), git: şablon yerine sayfa
  function evraklar() {
    var p = App.profil() || {}, out = [], lise = Y.kademeLise(p), ilk = Y.kademeKucuk(p);
    var ek = function (grup, x) { x.grup = grup; out.push(x); };
    var kayitVar = function (id, f) {
      var hepsi = function () { return belgeler(id).filter(f || function () { return true; }); };
      var bul = function () { return hepsi()[0] || null; }; bul.hepsi = hepsi; return bul;
    };
    ek('Temel', { k: 'program', a: 'Ders programı', git: '#/program', bloklar: programBloklari, bul: function () { var d = App.oku('oe_program', null); return d && d.hucre && Object.keys(d.hucre).some(function (k) { return String(d.hucre[k] || '').trim(); }) ? { guncel: null } : null; } });
    var dersler = App.benimDerslerim ? App.benimDerslerim() : [];
    if (!dersler.length) dersler = [p.brans || 'Dersim'];
    // Okul öncesinde yıllık ders planı yok ("5 Yaş" bir sınıf düzeyi değildir); sınıf öğretmeninin "Sınıf" dersi yerine ana dersleri gelir
    var ooKad = Y.kademeTur(p) === 'okuloncesi', sinifOgr = Y.kademeKucuk(p) && /^sınıf/i.test(String(p.brans || '').trim());
    // Rehber öğretmenin (PDR) yıllık ders planı, ŞÖK'ü ve DYK'sı yok; yerine okul rehberlik programı
    var pdr = /rehberlik/i.test(String(p.brans || ''));
    if (pdr) { dersler = []; ek('Temel', { k: 'okulRehberlik', a: 'Okul rehberlik ve psikolojik danışma programı', s: 'okul-rehberlik-programi', bul: kayitVar('okul-rehberlik-programi') }); }
    if (ooKad) dersler = [];
    else if (sinifOgr) dersler = dersler.filter(function (d) { return !/^sınıf/i.test(d); }).concat(['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler']).filter(function (d, i, a) { return a.indexOf(d) === i; });
    // Her ders ve her sınıf düzeyi için ayrı yıllık plan
    var pg = Y.siniflar(p).map(function (x) { return (String(x).match(/\d+/) || [''])[0]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var gno = function (s) { return (String(s || '').match(/\d+/) || [''])[0]; };
    dersler.forEach(function (d) {
      var ds = App.dersSiniflari ? App.dersSiniflari(d).map(String) : [], gs = pg.filter(function (g) { return ds.indexOf(g) >= 0; });
      if (sinifOgr) { gs = gs.filter(function (g) { return App.planAnahtar && App.planAnahtar(d, g); }); if (!gs.length) return; }
      // Ders öğretmenin sınıflarında okutulmuyorsa (Teknoloji ve Tasarım 7-8, sınıflar 5A, 6A) aynı kademedeki kendi düzeyleri gelir; boş plan üretilmez
      if (!gs.length && pg.length) { var kd = function (x) { x = +x; return x <= 4 ? 1 : x <= 8 ? 2 : 3; }, pk = pg.map(kd); gs = ds.filter(function (g) { return pk.indexOf(kd(g)) >= 0; }); }
      if (!gs.length) gs = pg.length ? pg : [''];
      gs.forEach(function (g) {
        ek('Temel', { k: 'yillik:' + d + ':' + g, a: 'Yıllık plan: ' + d + (g ? ' ' + g + '. sınıf' : ''), s: 'yillik-plan', on: g ? { ders: d, sinif: g + '. sınıf' } : { ders: d },
          bul: kayitVar('yillik-plan', function (b) { return duz(dersEs(b.degerler.ders)) === duz(dersEs(d)) && (!g || gno(b.degerler.sinif) === g); }) });
      });
    });
    // Zümre: her kademede yıl başı, 2. dönem başı, yıl sonu; ortaöğretimde ayrıca Kasım ve Nisan (Eğitim Kurulları ve Zümreleri Yönergesi md. 12/4)
    (lise ? [['Sene başı', 0], ['1. dönem (Kasım)', 2], ['2. dönem başı', 5], ['2. dönem (Nisan)', 7], ['Sene sonu', 9]] : [['Sene başı', 0], ['2. dönem başı', 5], ['Sene sonu', 9]]).forEach(function (x) {
      ek('Toplantılar', { k: 'zumre:' + x[0], a: 'Zümre tutanağı: ' + x[0], s: 'zumre', on: { donem: x[0] }, ay: x[1], bul: kayitVar('zumre', function (b) { return b.degerler.donem === x[0]; }) });
    });
    if (!Y.kademeKucuk(p) && !pdr) (lise ? [['1. dönem (Kasım)', 2], ['2. dönem (Nisan)', 7]] : [['1. dönem (Ekim)', 1], ['2. dönem (Şubat)', 5], ['Ders yılı sonu (Haziran)', 9]]).forEach(function (x) {
      ek('Toplantılar', { k: 'sok:' + x[0], a: 'ŞÖK tutanağı: ' + x[0], s: 'sok', on: { donem: x[0] }, ay: x[1], bul: kayitVar('sok', function (b) { return b.degerler.donem === x[0]; }) });
    });
    var rehber = String(p.rehberSinif || '').trim() || ilk;
    if (rehber) {
      // Rehber sınıfı profilden gelir, asistan yeniden sormaz (formda değiştirilebilir). Sınıf öğretmeninin tek sınıfı varsa o sınıf
      var tekSinif = Y.siniflar(p).filter(function (x) { return !/yaş/i.test(x); }), rs = String(p.rehberSinif || '').trim() || (tekSinif.length === 1 ? tekSinif[0] : '');
      var rOn = function (o) { o = o || {}; if (rs) o.sinif = rs; return Object.keys(o).length ? o : undefined; };
      [['1. dönem', 1], ['2. dönem', 5]].forEach(function (x) {
        ek('Sınıf rehberliği', { k: 'veli:' + x[0], a: 'Veli toplantısı tutanağı: ' + x[0], s: 'veli-toplanti', on: rOn({ donem: x[0] }), ay: x[1], bul: kayitVar('veli-toplanti', function (b) { return b.degerler.donem === x[0]; }) });
      });
      ek('Sınıf rehberliği', { k: 'veliKatilim', a: 'Veli toplantısı katılım listesi', s: 'veli-katilim', on: rOn(), ay: 1, bul: kayitVar('veli-katilim') });
      ek('Sınıf rehberliği', { k: 'rehPlan', a: 'Sınıf rehberlik yıllık çalışma planı', s: 'rehberlik-plan', on: rOn(), bul: kayitVar('rehberlik-plan') });
      ek('Sınıf rehberliği', { k: 'risk', a: 'Sınıf risk haritası', s: 'risk-haritasi', on: rOn(), ay: 1, bul: kayitVar('risk-haritasi') });
      ek('Sınıf rehberliği', { k: 'degerYillik', a: 'Değerler eğitimi yıllık planı', s: 'deger-yillik', on: rOn(), bul: kayitVar('deger-yillik') });
      ek('Sınıf rehberliği', { k: 'rehRapor', a: 'Sınıf rehberlik yıl sonu raporu', s: 'rehberlik-rapor', ay: 9, bul: kayitVar('rehberlik-rapor') });
    }
    var oo = Y.kademeTur(p) === 'okuloncesi';
    // Okul öncesinde yıllık plan yerine aylık eğitim planı (her ay) ve dönem sonlarında beceri edinim raporu (Planlı Yürütülme Yönergesi md. 4)
    if (oo) {
      ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'].forEach(function (ay, i) {
        ek('Planlar', { k: 'ooAylik:' + ay, a: 'Aylık eğitim planı: ' + ay, s: 'oo-aylik-plan', on: { ay: ay }, ay: i, bul: kayitVar('oo-aylik-plan', function (b) { return b.degerler.ay === ay; }) });
      });
      [['1. dönem', 4], ['2. dönem', 9]].forEach(function (x) {
        ek('Planlar', { k: 'ooBeceri:' + x[0], a: 'Beceri edinim raporu: ' + x[0], s: 'oo-beceri-raporu', on: { donem: x[0] }, ay: x[1], bul: kayitVar('oo-beceri-raporu', function (b) { return b.degerler.donem === x[0]; }) });
      });
    }
    if (!oo) ek('Etkinlikler', { k: 'kulupPlan', a: 'Kulüp yıllık çalışma planı', s: 'kulup-plan', bul: kayitVar('kulup-plan') });
    if (!oo) ek('Etkinlikler', { k: 'kulupListe', a: 'Kulüp öğrenci listesi ve yönetim kurulu', s: 'kulup-liste', bul: kayitVar('kulup-liste') });
    if (!oo) ek('Etkinlikler', { k: 'kulupRapor', a: 'Kulüp yıl sonu raporu', s: 'kulup-rapor', ay: 9, bul: kayitVar('kulup-rapor') });
    ek('Etkinlikler', { k: 'belirliGun', a: 'Belirli gün ve haftalar evrakı', s: 'belirli-gun', bul: kayitVar('belirli-gun') });
    ek('Etkinlikler', { k: 'sosyal', a: 'Sosyal etkinlik planı', s: 'sosyal-etkinlik', bul: kayitVar('sosyal-etkinlik') });
    if (ilk && !oo) ek('Duruma göre', { k: 'iyep', a: 'İYEP tema ve günlük ders planı (İYEP sınıfı varsa)', s: 'iyep-ders-plan', bul: kayitVar('iyep-ders-plan') });
    ek('Duruma göre', { k: 'bep', a: 'BEP planı (kaynaştırma öğrencisi varsa)', s: 'bep-plan', bul: kayitVar('bep-plan') });
    if (!ilk && !pdr) ek('Duruma göre', { k: 'dyk', a: 'DYK planı (kurs veriyorsan)', s: 'dyk-plan', bul: kayitVar('dyk-plan') });
    ek('Duruma göre', { k: 'egzersiz', a: 'Egzersiz çalışma planı (egzersiz veriyorsan)', s: 'egzersiz-plan', bul: kayitVar('egzersiz-plan') });
    return out;
  }
  var TEMEL_ALAN = ['ders', 'sinif', 'ogrenci', 'kulup', 'gun', 'konu', 'donem'];
  function yarimAlanlar(b) {
    var s = Sablonlar.bul(b.sablon), v = b.degerler || {}; if (!s) return [];
    return s.alanlar.filter(function (a) {
      if (!(a.z || TEMEL_ALAN.indexOf(a.k) >= 0) || (typeof a.goster === 'function' && !a.goster(v))) return false;
      var d = v[a.k]; return d == null || (typeof d === 'string' && !d.trim());
    }).map(function (a) { return a.l.replace(/\s*\(.*\)\s*$/, ''); });
  }
  // Dosyaya eklenen kayıtlar: oe_dosya_ek = { evrakAnahtarı: { belgeId: true } }. Belgelerim'de kayıtlı olmak tek başına "hazır" saymaz;
  // öğretmen "Dosyaya ekle" der ya da kutuyu işaretler. İşareti kaldırmak kaydı silmez, yalnız dosyadan çıkarır
  function ekliler() { return App.oku('oe_dosya_ek', {}); }
  function ekliKayitlar(x, ek) {
    if (!x.s || !x.bul.hepsi) return null;
    var m = (ek || ekliler())[x.k] || {}; return x.bul.hepsi().filter(function (b) { return m[b.id]; });
  }
  App.dosyaEkle = function (k, id, acik) {
    var ek = ekliler(); ek[k] = ek[k] || {};
    if (acik === false) delete ek[k][id]; else ek[k][id] = true;
    if (!Object.keys(ek[k]).length) delete ek[k];
    App.yaz('oe_dosya_ek', ek);
  };
  // Durum: hazir (dosyaya eklenmiş belge ya da "elimde var"), gerekmez, zamani (henüz zamanı gelmedi), eksik
  function durumu(x, isaret) {
    var ekl = ekliKayitlar(x), b = ekl ? ekl[0] || null : x.bul(), m = isaret[x.k];
    var aday = ekl ? x.bul.hepsi().filter(function (k) { return ekl.indexOf(k) < 0; }) : [];
    var sonuc = durumu2(x, b, m, ekl);
    sonuc.ekli = ekl || []; sonuc.aday = aday;
    if (!b && aday.length && sonuc.d !== 'gerekmez') sonuc.not = 'Daha önce hazırlamıştın, dosyaya ekleyebilirsin';
    return sonuc;
  }
  function durumu2(x, b, m, ekl) {
    if (b) {
      // Önizle'ye basmak belgeyi kaydeder: temel alanları boş kalmış belge "Hazır" değil "Yarım" görünür
      var bos = yarimAlanlar(b);
      if (bos.length) return { d: 'yarim', not: 'Yarım: ' + bos.slice(0, 2).join(', ').toLocaleLowerCase('tr-TR') + ' boş', b: b };
      return { d: 'hazir', not: ekl && ekl.length > 1 ? 'Dosyada ' + ekl.length + ' belge' : b.guncel ? 'Dosyada · ' + Y.tarih(new Date(b.guncel).toISOString().slice(0, 10)) : 'Hazır' };
    }
    if (m === 'var') return { d: 'hazir', not: 'Elimde var (işaretledin)' };
    if (m === 'yok') return { d: 'gerekmez', not: 'Gerekmiyor (işaretledin)' };
    if (x.ay != null && x.ay > ayIdx()) return { d: 'zamani', not: AY_AD[x.ay] + ' ayında hazırlanır' };
    return { d: 'eksik', not: 'Eksik' };
  }
  App.dosyaDurumu = function () {
    var isaret = App.oku('oe_dosya', {}), l = evraklar();
    return l.map(function (x) { var d = durumu(x, isaret); return { x: x, d: d }; });
  };

  // Asistanı belirli bir evrakla başlatır; bitince dosyaya ekleme düğmesi çıkar. yerine: "Yeniden hazırla"da dosyadaki eski belge
  // yenisiyle değişir (eski belge Belgelerim'de kalır)
  function hazirla(x, yerine) {
    if (x.git && !x.s) return App.git(x.git);
    window.__shHedef = { id: 's:' + x.s, on: x.on || null, dosya: x.k, yerine: yerine || null };
    App.git('#/asistan');
  }
  // "Şimdilik geç" denen evraklar bu oturumda sıradaki listesine gelmez
  var DS = { gec: {}, menu: null, soruSonra: false };
  function siradaki(liste, haric) {
    var uy = function (o) { return !DS.gec[o.x.k] && o.x.k !== haric; };
    // Önce eksik evraklar (ders programı en sona: doldurulmadan dönülse de düğme öteki evraklara geçer), sonra yarım kalanlar
    var ek = liste.filter(function (o) { return o.d.d === 'eksik' && uy(o); }), asil = ek.filter(function (o) { return o.x.grup !== 'Duruma göre' && o.x.k !== 'program'; });
    return asil[0] || ek.filter(function (o) { return o.x.k === 'program'; })[0] || ek[0] || liste.filter(function (o) { return o.d.d === 'yarim' && uy(o); })[0] || null;
  }
  function ac(o) { if (o.d.d === 'yarim') return App.git('#/form/' + o.d.b.sablon + '/' + o.d.b.id); hazirla(o.x); }
  App.dosyaSiradakiVar = function (haric) { return !!siradaki(App.dosyaDurumu(), haric); };
  // Asistandan: o evrakı geçip (ya da ekleyip) sıradaki eksiğe gider; kalmadıysa listeye döner
  App.dosyaSiradaki = function (haric, gec) {
    if (gec && haric) DS.gec[haric] = 1;
    var o = siradaki(App.dosyaDurumu(), haric);
    if (o) { App.bildir((gec ? 'Geçildi. ' : '') + 'Sıradaki: ' + o.x.a); return ac(o); }
    App.git('#/dosya');
  };
  // Bir belge dosyada hangi başlığa girer (önizlemedeki "Dosyaya ekle" için)
  App.dosyaYeri = function (id) {
    var ek = ekliler(), adaylar = evraklar().filter(function (x) { return x.s && x.bul.hepsi && x.bul.hepsi().some(function (b) { return b.id === id; }); });
    if (!adaylar.length) return null;
    var ekli = adaylar.filter(function (x) { return (ek[x.k] || {})[id]; })[0];
    if (ekli) return { k: ekli.k, a: ekli.a, ekli: true };
    var bos = adaylar.filter(function (x) { return !Object.keys(ek[x.k] || {}).length; })[0];
    return bos ? { k: bos.k, a: bos.a, ekli: false } : null;
  };
  // Tek düğmeyle hazırlanabilen planlar: yıllık planlar, sınıf rehberlik planı, değerler eğitimi planı
  var TOPLU_PLAN = ['yillik-plan', 'rehberlik-plan', 'deger-yillik'];
  function topluPlanlar(liste) { return liste.filter(function (o) { return TOPLU_PLAN.indexOf(o.x.s) >= 0 && (o.d.d === 'eksik' || o.d.d === 'zamani') && !o.d.ekli.length; }); }
  function planlariHazirla(l) {
    var n = 0, yeni = 0;
    l.forEach(function (o) {
      var b = o.d.aday[0] || null;
      if (!b) { b = App.belgeEkle(o.x.s, o.x.on || {}); if (b) yeni++; }
      if (b) { App.dosyaEkle(o.x.k, b.id); n++; }
    });
    return { n: n, yeni: yeni };
  }

  E.dosya = function () {
    App.ust('Öğretmen Dosyası', true);
    var isaret = App.oku('oe_dosya', {}), liste = App.dosyaDurumu();
    var say = function (d) { return liste.filter(function (o) { return o.d.d === d; }).length; };
    var hazir = say('hazir'), eksik = say('eksik') + say('yarim'), zaman = say('zamani'), toplam = liste.length - say('gerekmez');
    var topluN = liste.filter(function (o) { return o.d.d === 'hazir' && (o.d.ekli.length || (!o.x.s && o.x.bul()) || o.x.bloklar); }).length;
    var yuzde = toplam ? Math.round(hazir * 100 / toplam) : 0, tp = topluPlanlar(liste);
    var IK = { hazir: '✓', eksik: '○', yarim: '◐', zamani: '◷', gerekmez: '–' };
    var gruplar = [];
    liste.forEach(function (o) { if (gruplar.indexOf(o.x.grup) < 0) gruplar.push(o.x.grup); });
    // İlk girişte duruma bağlı evraklar sorulur: işaretlenmeyenler "Gerekmiyor" olur (sonra satırdan değiştirilebilir)
    var SORU = [['kulup', 'Kulüp danışmanlığı', ['kulupPlan', 'kulupListe', 'kulupRapor'], true], ['bep', 'Kaynaştırma öğrencisi (BEP)', ['bep']], ['dyk', 'DYK kursu', ['dyk']], ['egzersiz', 'Egzersiz çalışması', ['egzersiz']], ['iyep', 'İYEP sınıfı', ['iyep']]];
    var varK = function (k) { return liste.some(function (o) { return o.x.k === k; }); };
    var soru = SORU.filter(function (x) { return x[2].some(varK); });
    var soruGoster = soru.length && !App.oku('oe_dosya_soru', null) && !DS.soruSonra;
    var html = (soruGoster ? '<div class="kart dosya-soru"><b>Hangileri sende var?</b><p>İşaretlemediklerin listede “Gerekmiyor” olur, sonra değiştirebilirsin.</p>' + soru.map(function (x, i) {
      var hazirMi = x[2].some(function (k) { return liste.some(function (o) { return o.x.k === k && o.d.d === 'hazir'; }); });
      return '<label class="dosya-ek"><input type="checkbox" data-soru="' + i + '"' + (x[3] || hazirMi || x[2].some(function (k) { return isaret[k] === 'var'; }) ? ' checked' : '') + '><span>' + esc(x[1]) + '</span></label>';
    }).join('') + '<div class="yanyana"><button class="birincil" id="soruKaydet">Kaydet</button><button class="ikincil" id="soruSonra">Sonra</button></div></div>' : '') +
      '<div class="kart dosya-ozet"><div class="dosya-sayi"><b>' + hazir + '/' + toplam + '</b><span>evrak hazır</span></div>' +
      '<div class="dosya-cubuk"><i style="width:' + yuzde + '%"></i></div>' +
      '<p>' + (eksik ? eksik + ' evrak eksik' : 'Şu an eksik evrak yok') + (zaman ? ', ' + zaman + ' evrakın zamanı henüz gelmedi.' : '.') + '</p>' +
      (tp.length ? '<button class="birincil genis" id="dosyaPlanlar">Planlarımı hazırla (' + tp.length + ' plan)</button>' : '') +
      (eksik ? '<button class="' + (tp.length ? 'ikincil' : 'birincil') + ' genis" id="dosyaSiradaki">Sıradaki eksiği hazırla</button>' : '') +
      (topluN ? '<button class="' + (eksik ? 'ikincil' : 'birincil') + ' genis" id="dosyaToplu">Dosyayı tek Word ve PDF olarak al (' + topluN + ' evrak)</button>' : '') + '</div>';
    gruplar.forEach(function (g) {
      // Aynı türden birden çok evrak (her ders ve sınıfın yıllık planı, dönem dönem zümre ve ŞÖK) tek açılır başlıkta toplanır
      var AILE = { yillik: 'Yıllık planlar', zumre: 'Zümre tutanakları', sok: 'ŞÖK tutanakları', veli: 'Veli toplantısı tutanakları' };
      var aile = function (o) { var f = String(o.x.k).split(':'); return f.length > 1 && AILE[f[0]] ? f[0] : ''; };
      var acik = App.oku('oe_dosya_acik', {});
      var yap = function (o, i) {
        var m = isaret[o.x.k], dosyada = o.d.ekli.length || (!o.x.s && o.x.bul());
        var menu = DS.menu === o.x.k ? '<div class="dosya-menu" role="group" aria-label="' + esc(o.x.a) + '">' +
          (o.x.s || o.x.git ? '<button class="kucuk" data-hazirla="' + i + '">' + (dosyada ? (o.x.git ? 'Düzenle' : 'Yeniden hazırla') : 'Hazırla') + '</button>' : '') +
          (dosyada ? '' : '<button class="kucuk" data-isaretle="' + i + '" data-m="var"' + (m === 'var' ? ' disabled' : '') + '>Elimde var</button><button class="kucuk" data-isaretle="' + i + '" data-m="yok"' + (m === 'yok' ? ' disabled' : '') + '>Gerekmiyor</button>' +
            (m ? '<button class="kucuk" data-isaretle="' + i + '" data-m="">İşareti kaldır</button>' : '')) + '</div>' : '';
        return '<div class="satir dosya-satir d-' + o.d.d + '"><button class="dosya-ik" data-isaret="' + i + '" aria-label="Seçenekler: hazırla, elimde var, gerekmiyor" aria-expanded="' + (DS.menu === o.x.k) + '">' + IK[o.d.d] + '</button>' +
          '<span class="ad">' + esc(o.x.a) + '<small>' + esc(o.d.not) + '</small></span>' +
          (o.d.d === 'hazir' && !o.x.bul() ? '' : o.d.d === 'yarim' ? '<a class="kucuk dugme" href="#/form/' + esc(o.d.b.sablon) + '/' + esc(o.d.b.id) + '">Tamamla</a>' :
            !o.d.ekli.length && o.d.aday.length && o.d.d !== 'gerekmez' ? '<button class="kucuk" data-dosya-ekle="' + i + '">Dosyaya ekle</button>' :
            '<button class="kucuk" data-hazirla="' + i + '" data-dosya-hazirla="' + esc(o.x.k) + '">' + (o.d.d === 'hazir' ? (o.x.git ? 'Düzenle' : 'Yeniden hazırla') : 'Hazırla') + '</button>') + '</div>' +
          (o.d.ekli.length + o.d.aday.length && o.d.d !== 'gerekmez' ? '<div class="dosya-ekler" data-dosya-baslik="' + esc(o.x.k) + '">' + o.d.ekli.concat(o.d.aday).map(function (b) {
            return '<label class="dosya-ek"><input type="checkbox" data-dosya-ek="' + esc(b.id) + '" data-i="' + i + '"' + (o.d.ekli.indexOf(b) >= 0 ? ' checked' : '') + '><span>' + esc(App.belgeAdi ? App.belgeAdi(b) : (b.ad || b.sablon)) + '<small>' + (b.guncel ? Y.tarih(new Date(b.guncel).toISOString().slice(0, 10)) + (o.d.ekli.concat(o.d.aday).filter(function (y) { return App.belgeAdi(y) === App.belgeAdi(b); }).length > 1 ? ' ' + new Date(b.guncel).toTimeString().slice(0, 5) : '') : '') + (o.d.ekli.indexOf(b) >= 0 ? (yarimAlanlar(b).length ? ' · dosyada, ' + yarimAlanlar(b)[0].toLocaleLowerCase('tr-TR') + ' boş olduğu için Word’e girmez' : ' · dosyada') : ' · dosyada değil') + '</small></span></label>';
          }).join('') + (o.d.ekli.length && o.x.s ? '<button class="kucuk dosya-bir-daha" data-bir-daha="' + i + '">+ Bir tane daha ekle</button>' : '') + '</div>' : '') + menu;
      };
      var ici = liste.map(function (o, i) { return { o: o, i: i }; }).filter(function (z) { return z.o.x.grup === g; }), yapildi = {};
      html += '<div class="bolum">' + esc(g) + '</div><div class="liste dosya-liste">' + ici.map(function (z) {
        var f = aile(z.o), uye = f ? ici.filter(function (y) { return aile(y.o) === f; }) : [];
        if (uye.length < 2) return yap(z.o, z.i);
        if (yapildi[f]) return ''; yapildi[f] = 1;
        var hz = uye.filter(function (y) { return y.o.d.d === 'hazir'; }).length, sayilan = uye.filter(function (y) { return y.o.d.d !== 'gerekmez'; }).length;
        return '<details class="dosya-aile" data-aile="' + f + '"' + (acik[f] ? ' open' : '') + '><summary><span class="ad">' + AILE[f] + '<small>' + hz + '/' + sayilan + ' dosyada' + (hz < sayilan ? ', açıp eksikleri hazırla' : '') + '</small></span><i class="ok">▾</i></summary>' +
          uye.map(function (y) { return yap(y.o, y.i); }).join('') + '</details>';
      }).join('') + '</div>';
    });
    html += '<a class="bilgi-cip" href="#/form/ogretmen-dosyasi/yeni">' + window.ikonSvg('klasor', 'ui') + '<span><b>Yalnız kapak ve içindekiler</b>Dosyanın kapağını ve içindekiler sayfasını ayrı hazırla</span></a>';
    html += App.profilNotu() + '<p class="ipucu">Her başlıkta önce “Hazırla” de, bitince “Dosyaya ekle” ile buraya işlenir. Daha önce hazırladıkların başlığın altında kutucukla görünür: işaretlediğin dosyaya girer, işareti kaldırırsan belge silinmez, yalnız dosyadan çıkar. Hepsi bitince yukarıdaki düğmeyle kapak ve içindekilerle birlikte tek Word ve tek PDF dosyası alırsın. Basılı olarak elinde olan ya da sana gerekmeyen bir evrakın solundaki yuvarlağa dokun, “Elimde var” veya “Gerekmiyor” de.</p>';
    $('#icerik').innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll('.dosya-aile'), function (d) { d.addEventListener('toggle', function () { var a = App.oku('oe_dosya_acik', {}); a[d.getAttribute('data-aile')] = d.open; App.yaz('oe_dosya_acik', a); }); });
    // Yeniden hazırla: dosyadaki eski belgenin yerine geçer. Bir tane daha: eskisi de dosyada kalır
    Array.prototype.forEach.call(document.querySelectorAll('[data-hazirla]'), function (b) { b.onclick = function () { var o = liste[+b.getAttribute('data-hazirla')]; DS.menu = null; hazirla(o.x, o.d.ekli.length === 1 ? o.d.ekli[0].id : null); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-bir-daha]'), function (b) { b.onclick = function () { hazirla(liste[+b.getAttribute('data-bir-daha')].x); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-isaretle]'), function (b) {
      b.onclick = function () {
        var o = liste[+b.getAttribute('data-isaretle')], m = b.getAttribute('data-m');
        if (m) isaret[o.x.k] = m; else delete isaret[o.x.k];
        DS.menu = null; App.yaz('oe_dosya', isaret); App.bildir(m === 'var' ? 'Elimde var olarak işaretlendi' : m === 'yok' ? 'Gerekmiyor olarak işaretlendi' : 'İşaret kaldırıldı'); E.dosya();
      };
    });
    if ($('#dosyaPlanlar')) $('#dosyaPlanlar').onclick = function () {
      this.disabled = true;
      var r = planlariHazirla(tp);
      App.bildir(r.n + ' plan dosyaya eklendi' + (r.yeni ? ', ' + r.yeni + ' tanesi yeni hazırlandı' : ''));
      E.dosya();
    };
    if ($('#soruKaydet')) $('#soruKaydet').onclick = function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-soru]'), function (c) {
        soru[+c.getAttribute('data-soru')][2].forEach(function (k) {
          if (!varK(k)) return;
          if (c.checked) { if (isaret[k] === 'yok') delete isaret[k]; } else if (!liste.some(function (o) { return o.x.k === k && o.d.ekli.length; })) isaret[k] = 'yok';
        });
      });
      App.yaz('oe_dosya', isaret); App.yaz('oe_dosya_soru', 1); App.bildir('Kaydedildi'); E.dosya();
    };
    if ($('#soruSonra')) $('#soruSonra').onclick = function () { DS.soruSonra = true; E.dosya(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-dosya-ekle]'), function (b) {
      b.onclick = function () { var o = liste[+b.getAttribute('data-dosya-ekle')]; App.dosyaEkle(o.x.k, o.d.aday[0].id); App.bildir('Dosyaya eklendi'); E.dosya(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-dosya-ek]'), function (c) {
      c.onchange = function () { var o = liste[+c.getAttribute('data-i')]; App.dosyaEkle(o.x.k, c.getAttribute('data-dosya-ek'), c.checked); App.bildir(c.checked ? 'Dosyaya eklendi' : 'Dosyadan çıkarıldı, belge Belgelerim’de duruyor'); E.dosya(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-isaret]'), function (b) {
      b.onclick = function () {
        // Simgeye dokununca seçenekler açılır: Hazırla / Elimde var / Gerekmiyor
        var k = liste[+b.getAttribute('data-isaret')].x.k;
        DS.menu = DS.menu === k ? null : k; E.dosya();
        var mn = document.querySelector('.dosya-menu'); if (mn && mn.scrollIntoView) mn.scrollIntoView({ block: 'nearest' });
      };
    });
    if ($('#dosyaToplu')) $('#dosyaToplu').onclick = function () { App.git('#/dosya-toplu'); };
    if ($('#dosyaSiradaki')) $('#dosyaSiradaki').onclick = function () {
      // Listeden basılınca "şimdilik geç" denenler de yeniden sıraya girer
      DS.gec = {};
      var o = siradaki(liste); if (o) ac(o);
    };
  };

  // Toplu dosya: kapak + içindekiler + hazır evrakların hepsi, tek Word ve tek PDF
  E['dosya-toplu'] = function () {
    App.ust('Toplu Dosya', true);
    $('#icerik').innerHTML = '<p class="bos">Evraklar birleştiriliyor…</p>';
    var liste = App.dosyaDurumu().filter(function (o) { return o.d.d === 'hazir'; }), h0 = location.hash;
    var kayitlar = [], adlar = [], sabit = [], basili = [];
    liste.forEach(function (o) {
      if (o.x.bloklar) { var bl = o.x.bloklar(); if (bl) sabit.push({ sira: kayitlar.length, ad: o.x.a, bl: bl }); return; }
      var l = ekliKayitlar(o.x) || (o.x.bul.hepsi ? o.x.bul.hepsi() : []);
      // "Elimde var" işaretli evraklar içindekilerde basılı olarak yer alır
      if (!l.length) { basili.push(o.x.a); return; }
      // İçindekilerde dosyadaki başlık adı yazar; aynı başlıkta birden çok belge varsa hangi gün, konu ya da sınıf olduğu eklenir
      l.forEach(function (b) {
        var v = b.degerler || {}, ayirt = l.length > 1 ? [v.gun, v.konu, v.ogrenci, v.sinif, v.tarih ? Y.tarih(v.tarih) : ''].filter(function (x) { return x && typeof x === 'string'; })[0] : '';
        kayitlar.push(b); adlar.push(o.x.a + (ayirt ? ' (' + String(ayirt).split('\n')[0] + ')' : ''));
      });
    });
    App.topluHazirla(kayitlar, function (parcalar) {
      if (location.hash !== h0) return;
      if (parcalar.length === adlar.length) parcalar.forEach(function (x, i) { x.ad = adlar[i]; });
      sabit.slice().reverse().forEach(function (s) { parcalar.splice(s.sira, 0, { ad: s.ad, bl: s.bl, yatay: false }); });
      var P = App.profil() || {}, ks = Sablonlar.bul('ogretmen-dosyasi');
      // Sayfa numaraları: her evrak A4'te kaç sayfa tutuyor ölçülür (kapak 1. sayfa)
      var say = parcalar.map(function (x) { return sayfaSay(x.bl, x.yatay); });
      var kapakYap = function (kapakS) {
        var no = kapakS + 1, icerik = parcalar.map(function (x, i) { var r = { a: x.ad, s: no }; no += say[i]; return r; });
        return ks.olustur({ baslik: 'ÖĞRETMEN DOSYASI', tarih: Y.bugun(), _icerik: icerik.concat(basili.map(function (a) { return { a: a, s: 'Basılı' }; })) }, P);
      };
      var kapak = kapakYap(1), ks2 = sayfaSay(kapak, false);
      if (ks2 > 1) kapak = kapakYap(ks2);
      parcalar.unshift({ ad: 'Kapak ve içindekiler', bl: kapak, yatay: false });
      goster(parcalar, null, null, null, true);
    });
  };
  // Bütün yıllık planlar: eksik ders ve sınıf planlarını varsayılanlarla oluşturur, hepsini tek dosyada gösterir
  App.yillikEksikleri = function () {
    var l = evraklar().filter(function (x) { return x.s === 'yillik-plan'; });
    return { toplam: l.length, eksik: l.filter(function (x) { return !x.bul(); }) };
  };
  // Defter Doldur için: profildeki her ders ve sınıf düzeyi (kayıtlı plan varsa onunla)
  App.yillikListesi = function () {
    return evraklar().filter(function (x) { return x.s === 'yillik-plan'; }).map(function (x) {
      return { ders: x.on.ders, g: x.on.sinif ? (String(x.on.sinif).match(/\d+/) || [''])[0] : '', kayit: x.bul() };
    });
  };
  // Günlük planlar: istenen haftalar tek Word dosyasında ya da her hafta ayrı Word dosyası olarak
  var GT = { ders: '', sinif: '', sec: null };
  E['gunluk-toplu'] = function () {
    App.ust('Günlük Planları İndir', true);
    var P = App.profil() || {}, A = window.Android || null, MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (Y.kademeTur(P) === 'okuloncesi') {
      $('#icerik').innerHTML = '<p class="bos">Okul öncesinde ders planı yerine günlük eğitim akışı hazırlanır. Onu Okul Öncesi Planları içindeki Günlük Plan’dan hazırlayabilirsin.</p><a class="dugme birincil genis" href="#/form/oo-gunluk-plan/yeni">Günlük planı aç</a>';
      return;
    }
    var siniflar = Y.siniflar(P), planli = function (d) { return siniflar.some(function (s) { return App.planAnahtar(d, s); }); };
    // Profildeki ders öğretmenin sınıflarında okutulmuyorsa (Teknoloji ve Tasarım 7-8, sınıflar 5A, 6A) o dersin kendi kademesindeki düzeyleri gelir
    var kadT = { ilkokul: [1, 4], ortaokul: [5, 8], lise: [9, 12] }[Y.kademeTur(P)] || [1, 12];
    var duzeyli = function (d) { var o = []; for (var g = kadT[0]; g <= kadT[1]; g++) if (App.planAnahtar(d, g + '. sınıf')) o.push(g + '. sınıf'); return o; };
    var dersler = (App.benimDerslerim ? App.benimDerslerim() : []).filter(function (d) { return planli(d) || (!/^sınıf/i.test(d) && duzeyli(d).length); });
    var duzeyNotu = '';
    // Sınıf öğretmeni: ana dersler
    if (!dersler.length && Y.kademeKucuk(P)) dersler = ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce'].filter(planli);
    // "Başka ders seç": önce kademe, sonra o kademenin MEB planı olan dersleri, sonra sınıf düzeyleri
    var KAD = { 'İlkokul': [1, 4], 'Ortaokul': [5, 8], 'Lise': [9, 12] };
    var kadOn = { ilkokul: 'İlkokul', ortaokul: 'Ortaokul', lise: 'Lise' }[Y.kademeTur(P)] || 'Ortaokul';
    if (!KAD[GT.kad]) GT.kad = kadOn;
    if (!dersler.length) GT.baska = true;
    var kadSin = function (d) { var a = KAD[GT.kad], o = []; for (var g = a[0]; g <= a[1]; g++) if (App.planAnahtar(d, g + '. sınıf')) o.push(g); return o; };
    var diger = Object.keys(window.MEB_PLAN_LISTE || {}).filter(function (d) {
      // Seçilen kademede sınıf aralığı kadSin ile süzülür; okul türüne özel dersler (müzik, spor, AİHL) yalnız o okul türünde
      var k = window.dersKatalogBul ? window.dersKatalogBul(d) : null, ozel = k && /Müzik Okulu|Spor Ortaokulu|AİHL/.test(k.g);
      return kadSin(d).length && (!ozel || !window.okulTuruUygun || window.okulTuruUygun(d, { okul: P.okul, kademe: GT.kad }));
    }).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    var sinifUygun;
    if (GT.baska) {
      if (diger.indexOf(GT.ders) < 0) GT.ders = '';
      sinifUygun = GT.ders ? kadSin(GT.ders).map(function (g) { return g + '. sınıf'; }) : [];
    } else {
      if (dersler.indexOf(GT.ders) < 0) GT.ders = dersler[0] || '';
      sinifUygun = siniflar.filter(function (x) { return App.planAnahtar(GT.ders, x); });
      if (!sinifUygun.length && GT.ders) { sinifUygun = duzeyli(GT.ders); duzeyNotu = App.dersDuzeyNotu ? App.dersDuzeyNotu(GT.ders) : ''; }
    }
    if (!GT.sinif || sinifUygun.indexOf(GT.sinif) < 0) { GT.sinif = sinifUygun[0] || ''; GT.sec = null; }
    var opt = function (l, v) { return l.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + App.esc(x) + '</option>'; }).join(''); };
    var secimHtml = (dersler.length ? '<div class="alan"><label>Ders</label><select id="gtDers">' + opt(dersler, GT.baska ? '' : GT.ders) + '<option value="_baska"' + (GT.baska ? ' selected' : '') + '>Başka ders seç…</option></select></div>' :
        '<p class="ipucu">Profilindeki dersler için MEB planı yok. Önce kademeyi, sonra dersi seç.</p>') +
      (GT.baska ? '<div class="alan"><label>Kademe</label><select id="gtKad">' + opt(Object.keys(KAD), GT.kad) + '</select></div>' +
        '<div class="alan"><label>Hangi ders?</label><select id="gtBaska">' + (GT.ders ? '' : '<option value="">Ders seçin…</option>') + opt(diger, GT.ders) + '</select></div>' : '') +
      (GT.ders ? '<div class="alan"><label>Sınıf</label><select id="gtSinif">' + opt(sinifUygun, GT.sinif) + '</select></div>' : '') +
      (duzeyNotu ? '<p class="ipucu">' + App.esc(duzeyNotu) + ' <a href="#/profil">Profilime ekle</a></p>' : '') + (GT.baska ? '' : App.profilNotu());
    var secimBagla = function () {
      var yenile = function () { GT.sec = null; E['gunluk-toplu'](); };
      if ($('#gtDers')) $('#gtDers').onchange = function () { GT.baska = this.value === '_baska'; GT.ders = GT.baska ? '' : this.value; GT.sinif = ''; yenile(); };
      if ($('#gtKad')) $('#gtKad').onchange = function () { GT.kad = this.value; GT.ders = ''; GT.sinif = ''; yenile(); };
      if ($('#gtBaska')) $('#gtBaska').onchange = function () { GT.ders = this.value; GT.sinif = ''; yenile(); };
      if ($('#gtSinif')) $('#gtSinif').onchange = function () { GT.sinif = this.value; yenile(); };
    };
    if (!GT.ders || !GT.sinif) {
      $('#icerik').innerHTML = secimHtml + (!GT.baska ? '<p class="bos">Profilindeki ders ve sınıflar için MEB planı bulunamadı.</p>' : '');
      secimBagla();
      return;
    }
    var key = App.planAnahtar(GT.ders, GT.sinif);
    if (!window.MEB_PLAN[key]) { $('#icerik').innerHTML = '<p class="bos">Plan hazırlanıyor…</p>'; return App.planYukle(key, function () { E['gunluk-toplu'](); }); }
    var hafta = App.planSatirlari({ ders: GT.ders, sinif: GT.sinif, kaynak: 'MEB çerçeve planı' }).filter(function (r) { return !r.tatil && r.meb; });
    var bug = Y.bugun(), simdi = hafta.filter(function (r) { return r.h.bas <= bug; }).length;
    if (!GT.sec) GT.sec = {};
    $('#icerik').innerHTML =
      secimHtml +
      '<div class="yanyana"><button class="ikincil" id="gtSimdi">Şimdiye kadarki tüm haftalar' + (simdi ? ' (' + simdi + ')' : '') + '</button><button class="ikincil" id="gtTemizle">Seçimi temizle</button></div>' +
      '<div class="kart hafta-liste">' + hafta.map(function (r, i) {
        return '<label class="hafta-sec"><input type="checkbox" data-i="' + i + '"' + (GT.sec[r.h.no] ? ' checked' : '') + '><span><b>' + r.h.no + '. hafta</b> (' + Y.tarih(r.h.bas) + ' - ' + Y.tarih(r.h.bit) + ')' +
          (r.h.bas <= bug && r.h.bit >= bug ? ' · bu hafta' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<p class="ipucu" id="gtSay"></p>' +
      '<button class="birincil genis" id="gtTek">Tek Word dosyası</button>' +
      '<button class="ikincil genis" id="gtAyri">Her hafta ayrı Word dosyası</button>';
    var secilen = function () { return hafta.filter(function (r) { return GT.sec[r.h.no]; }); };
    secimBagla();
    var say = function () { var n = secilen().length; $('#gtSay').textContent = n ? n + ' hafta seçili.' : 'İndirmek istediğin haftaları işaretle.'; };
    say();
    Array.prototype.forEach.call(document.querySelectorAll('.hafta-sec input'), function (c) {
      c.onchange = function () { GT.sec[hafta[+c.getAttribute('data-i')].h.no] = c.checked; say(); };
    });
    // İçinde bulunulan hafta da dahil
    $('#gtSimdi').onclick = function () { hafta.forEach(function (r) { GT.sec[r.h.no] = r.h.bas <= bug; }); E['gunluk-toplu'](); };
    $('#gtTemizle').onclick = function () { GT.sec = {}; E['gunluk-toplu'](); };
    var hazirla = function (cb) {
      var l = secilen();
      if (!l.length) { App.bildir('Önce en az bir hafta seç'); return; }
      $('#gtTek').disabled = $('#gtAyri').disabled = true; App.bildir(l.length + ' plan hazırlanıyor…');
      // Her haftaya önceki haftalarda kullanılmamış bir öğrenme çıktısı verilir (aynı çıktı haftalarca tekrar etmesin)
      var kul = {}, kod = window.ciktiKoduBul;
      var isler = l.map(function (r) {
        var cs = String(r.icerik || '').split('\n').map(function (x) { return x.trim(); }).filter(kod);
        var c = cs.filter(function (x) { return !kul[kod(x)]; })[0] || '';
        if (c) kul[kod(c)] = 1;
        var on = { ders: GT.ders, sinif: GT.sinif, gunu: dersGunu(r.h) };
        if (c && cs.length > 1) on.secCikti = c;
        return { sablon: 'gunluk-plan', degerler: App.degerlerDoldur('gunluk-plan', on) };
      });
      App.topluHazirla(isler, function (parcalar) {
        parcalar.forEach(function (x, i) { x.hafta = l[i]; });
        cb(parcalar);
      });
    };
    // Ders programı doluysa planın tarihi o sınıfın dersinin olduğu gün olur; yoksa haftanın ilk okul günü
    function dersGunu(h) {
      var prog = App.oku ? App.oku('oe_program', null) : null, n = function (x) { return String(x || '').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9]/g, ''); };
      var sn = n(GT.sinif), dn = n(GT.ders).slice(0, 6), gunler = [];
      if (prog && prog.hucre) for (var gi = 0; gi < 5; gi++) for (var s = 0; s < (prog.saat || 10); s++) {
        var c = n(prog.hucre[gi + '-' + s]); if (!c) continue;
        var sinifVar = /\d/.test(c) ? c.indexOf(sn) >= 0 : true;
        if (sinifVar && (c.indexOf(sn) >= 0 || c.indexOf(dn) >= 0) && gunler.indexOf(gi) < 0) gunler.push(gi);
      }
      var gun = function (i) { var d = new Date(h.bas + 'T00:00:00'); d.setDate(d.getDate() + i); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
      var aday = gunler.map(gun).concat([0, 1, 2, 3, 4].map(gun));
      for (var i = 0; i < aday.length; i++) if (aday[i] <= h.bit && !Y.kapaliGun(aday[i])) return aday[i];
      return h.bas;
    }
    var temiz = function (t) { return t.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim(); };
    $('#gtTek').onclick = function () {
      hazirla(function (parcalar) {
        goster(parcalar, 'Günlük Planlar', temiz('Günlük planlar ' + GT.ders + ' ' + GT.sinif), parcalar.length + ' hafta · her hafta yeni sayfada');
      });
    };
    $('#gtAyri').onclick = function () {
      hazirla(function (parcalar) {
        var i = 0;
        (function sonraki() {
          if (i >= parcalar.length) { App.bildir(parcalar.length + ' Word dosyası İndirilenler/Ogretmen Evrak klasörüne kaydedildi'); E['gunluk-toplu'](); return; }
          var x = parcalar[i++], ad = temiz('Günlük plan ' + GT.ders + ' ' + GT.sinif + ' ' + x.hafta.h.no + '. hafta (' + Y.tarih(x.hafta.h.bas) + ')') + '.docx';
          var d = Docx.toBase64(Docx.make(x.bl));
          if (A) A.saveFile(ad, d, MIME); else App.dosyaIndir(ad, d, MIME);
          setTimeout(sonraki, 400);
        })();
      });
    };
  };
  // Bütün yıllık planlarım: öğretmen ders ders hangi sınıf düzeylerinin planını istediğini işaretler, seçilenler tek Word ya da PDF olur
  function tpDersler() {
    var l = evraklar().filter(function (x) { return x.s === 'yillik-plan' && x.on.ders; }), out = [];
    l.forEach(function (x) { if (out.indexOf(x.on.ders) < 0) out.push(x.on.ders); });
    return { dersler: out, kendi: l.filter(function (x) { return x.on.sinif; }).map(function (x) { return x.on.ders + '|' + (String(x.on.sinif).match(/\d+/) || [''])[0]; }) };
  }
  function tpDuzeyler(d) {
    var P = App.profil() || {}, ds = (App.dersSiniflari ? App.dersSiniflari(d) : []).map(Number);
    var pg = Y.siniflar(P).filter(function (x) { return !/yaş|anasınıf/i.test(x); }).map(function (x) { return +((String(x).match(/\d+/) || [0])[0]); }).filter(Boolean);
    var kd = function (x) { return x <= 4 ? 1 : x <= 8 ? 2 : 3; }, pk = pg.length ? pg.map(kd) : ({ ilkokul: [1], ortaokul: [2], lise: [3] }[Y.kademeTur(P)] || []);
    var k = pk.length ? ds.filter(function (x) { return pk.indexOf(kd(x)) >= 0; }) : ds;
    return (k.length ? k : ds).map(function (g) { return { g: String(g), plan: !App.planAnahtar || !!App.planAnahtar(d, g + '. sınıf') }; });
  }
  function tpKayit(d, g) {
    var gno = function (x) { return (String(x || '').match(/\d+/) || [''])[0]; };
    var b = belgeler('yillik-plan').filter(function (b) { return duz(dersEs(b.degerler.ders)) === duz(dersEs(d)) && gno(b.degerler.sinif) === g; })[0];
    return b || App.belgeEkle('yillik-plan', { ders: d, sinif: g + '. sınıf' });
  }
  E['tum-planlar'] = function () {
    App.ust('Yıllık Planlarım', true);
    var T = tpDersler(), ayar = App.oku('oe_tumplan', null) || {}, ek = (ayar.ek || []).filter(function (d) { return T.dersler.indexOf(d) < 0; });
    var dersler = T.dersler.concat(ek), sec = ayar.sec || T.kendi.slice();
    var gecerli = {}; dersler.forEach(function (d) { tpDuzeyler(d).forEach(function (x) { if (x.plan) gecerli[d + '|' + x.g] = 1; }); });
    sec = sec.filter(function (k) { return gecerli[k]; });
    var sakla = function () { App.yaz('oe_tumplan', { sec: sec, ek: ek }); };
    var tumDers = Object.keys(window.MEB_PLAN_LISTE || {}).filter(function (d) { return dersler.indexOf(d) < 0; }).sort(function (x, y) { return x.localeCompare(y, 'tr'); });
    $('#icerik').innerHTML = '<p class="ipucu">İstediğin ders ve sınıfları işaretle. Seçilenler tek dosyada, her plan yeni sayfadan başlar.</p>' +
      '<div class="tp-arac"><button type="button" class="kucuk" id="tpHepsi">Hepsini seç</button><button type="button" class="kucuk" id="tpTemizle">Temizle</button></div>' +
      dersler.map(function (d) {
        return '<div class="kart tp-ders"><b>' + esc(d) + '</b><div class="cip-grup">' + tpDuzeyler(d).map(function (x) {
          var k = d + '|' + x.g;
          return x.plan ? '<button type="button" class="cip' + (sec.indexOf(k) >= 0 ? ' secili' : '') + '" data-ders="' + esc(d) + '" data-sinif="' + x.g + '">' + x.g + '. sınıf</button>'
            : '<button type="button" class="cip" disabled title="MEB planı yok">' + x.g + '. sınıf (plan yok)</button>';
        }).join('') + '</div></div>';
      }).join('') +
      App.profilNotu() + (tumDers.length ? '<select id="tpEkle"><option value="">+ Başka ders ekle</option>' + tumDers.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('') + '</select>' : '') +
      '<div class="tp-alt"><button type="button" class="birincil" id="tpWord"></button><button type="button" class="ikincil" id="tpPdf">PDF</button></div>' +
      '<button type="button" class="ikincil genis" id="tpDosya">Seçilenleri Öğretmen Dosyası’na ekle</button>';
    var sayac = function () { var n = sec.length, w = $('#tpWord'), pd = $('#tpPdf'); w.textContent = n ? 'Seçilen ' + n + ' planı tek Word yap' : 'Plan seç'; w.disabled = pd.disabled = $('#tpDosya').disabled = !n; };
    sayac();
    $('#icerik').onclick = function (e) {
      var b = e.target.closest('[data-ders]'); if (!b) return;
      var k = b.getAttribute('data-ders') + '|' + b.getAttribute('data-sinif'), i = sec.indexOf(k);
      if (i >= 0) sec.splice(i, 1); else sec.push(k);
      b.classList.toggle('secili', i < 0); sakla(); sayac();
    };
    var hepsi = function (on) { sec = on ? Object.keys(gecerli) : []; Array.prototype.forEach.call(document.querySelectorAll('.tp-ders [data-ders]'), function (b) { b.classList.toggle('secili', on); }); sakla(); sayac(); };
    $('#tpHepsi').onclick = function () { hepsi(true); };
    $('#tpTemizle').onclick = function () { hepsi(false); };
    if ($('#tpEkle')) $('#tpEkle').onchange = function () { var d = this.value; if (!d) return; ek.push(d); sakla(); E['tum-planlar'](); };
    var hazirla = function (tur) {
      if (!sec.length) return;
      // Ders ve sınıf sırasıyla
      var sira = sec.slice().sort(function (x, y) { var a = x.split('|'), b = y.split('|'), da = dersler.indexOf(a[0]), db = dersler.indexOf(b[0]); return da - db || a[1] - b[1]; });
      var once = belgeler('yillik-plan').length, kayitlar = [], yeni = 0, h0 = location.hash;
      $('#icerik').innerHTML = '<p class="bos">Planlar hazırlanıyor…</p>';
      // Kayıtlar tek tek açılır ki çok plan seçilince uygulama donmasın
      (function sonraki(i) {
        if (location.hash !== h0) return;
        if (i < sira.length) { var a = sira[i].split('|'), k = tpKayit(a[0], a[1]); if (k) kayitlar.push(k); return setTimeout(function () { sonraki(i + 1); }, 0); }
        yeni = belgeler('yillik-plan').length - once; bitir();
      })(0);
      var bitir = function () { App.topluHazirla(kayitlar, function (parcalar) {
        if (location.hash !== h0) return;
        if (yeni) App.bildir(yeni + ' yeni plan Belgelerim’e kaydedildi');
        var P = App.profil() || {};
        goster(parcalar, 'Yıllık Planlarım', ('Yıllık planlar ' + (P.ogretmen || '') + ' ' + (P.egitimYili || '')).replace(/\s+/g, ' ').trim().replace(/[\\/:*?"<>|]/g, '-'), parcalar.length + ' plan');
        var btn = $(tur === 'pdf' ? '#tPdf' : '#tWord'); if (btn && window.Android) btn.click();
      }); };
    };
    // Seçilen planlar kaydedilir ve dosyadaki ders/sınıf başlığına eklenir (başlıkta zaten belge varsa dokunulmaz)
    $('#tpDosya').onclick = function () {
      // Dosya başlıkları bir kez çıkarılır; kayıtlar tek tek açılır ki çok plan seçilince uygulama donmasın
      var btn = this, n = 0, h0 = location.hash, ek = ekliler(), basliklar = {};
      evraklar().forEach(function (x) { if (x.s === 'yillik-plan') basliklar[x.k] = 1; });
      btn.disabled = true;
      (function sonraki(i) {
        if (location.hash !== h0) return;
        if (i >= sec.length) { App.bildir(n ? n + ' plan Öğretmen Dosyası’na eklendi' : 'Seçilen planlar zaten dosyada ya da dosyada başlığı yok'); btn.disabled = false; return; }
        var a = sec[i].split('|'), k = 'yillik:' + a[0] + ':' + a[1];
        if (basliklar[k] && !Object.keys(ek[k] || {}).length) { var b = tpKayit(a[0], a[1]); if (b) { App.dosyaEkle(k, b.id); ek[k] = {}; ek[k][b.id] = true; n++; } }
        setTimeout(function () { sonraki(i + 1); }, 0);
      })(0);
    };
    $('#tpWord').onclick = function () { hazirla('word'); };
    $('#tpPdf').onclick = function () { hazirla('pdf'); };
  };
  // Bir evrakın A4'te kaç sayfa tuttuğu: baskı ölçüsünde (2 cm kenar boşluğu, yatayda 1,2 cm) görünmez bir kutuda ölçülür
  function sayfaSay(bl, yatay) {
    var d = document.createElement('div');
    d.className = 'sayfa sayfa-olc' + (yatay ? ' yatay-sayfa' : '');
    d.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;zoom:1;padding:0;min-height:0;font-size:11pt;width:' + (yatay ? 1032 : 643) + 'px';
    d.innerHTML = App.bloklarHtml(bl); document.body.appendChild(d);
    var h = d.scrollHeight; document.body.removeChild(d);
    return Math.max(1, Math.ceil((h - 8) / (yatay ? 703 : 971)));
  }
  function goster(parcalar, baslik, dosyaAdi, ozet, sayfaNo) {
    var A = window.Android || null, MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    var P = App.profil() || {}, ad = dosyaAdi || ('Öğretmen Dosyası ' + (P.ogretmen || '') + ' ' + (P.egitimYili || '')).replace(/\s+/g, ' ').trim().replace(/[\\/:*?"<>|]/g, '-');
    var B = function (id, ik, yazi, cls) { return '<button class="ust-arac' + (cls ? ' ' + cls : '') + '" id="' + id + '" aria-label="' + yazi + '">' + window.ikonSvg(ik, 'ui') + '<span>' + yazi + '</span></button>'; };
    App.ust(baslik || 'Toplu Dosya', true, '<div class="ust-araclar">' + B('tPdf', 'pdf', 'PDF', 'vurgu') + B('tWord', 'word', 'Word', 'vurgu') + B('tPay', 'paylas', 'Paylaş') + '</div>');
    var ps = document.getElementById('sayfaYonu');
    if (!ps) { ps = document.createElement('style'); ps.id = 'sayfaYonu'; document.head.appendChild(ps); }
    // Öğretmen dosyasında sayfaların altına sayfa numarası basılır (içindekilerdeki numaralarla aynı)
    var no = sayfaNo ? ' @bottom-center { content: counter(page); font-size: 10pt; }' : '';
    ps.textContent = '@media print { @page { size: A4 portrait; margin: 2cm;' + no + ' } @page yatay { size: A4 landscape; margin: 1.2cm;' + no + ' } .toplu .yatay-sayfa { page: yatay; } .toplu .sayfa-kap + .sayfa-kap { break-before: page; page-break-before: always; } }';
    $('#icerik').innerHTML = '<div class="onizle-ust">' + window.ikonSvg('goz', 'ui') + '<span><b>' + esc(ad) + '</b>' + (ozet || parcalar.length + ' bölüm · kapak ve içindekiler dahil') + '</span></div>' +
      '<div class="toplu">' + parcalar.map(function (x, i) {
        return '<div class="sayfa-kap"><div class="sayfa' + (x.yatay ? ' yatay-sayfa' : '') + '">' + App.bloklarHtml(x.bl) + '</div></div>';
      }).join('') + '</div>' +
      '<p class="ipucu">Her evrak yeni sayfadan başlar; yatay evraklar yatay sayfada kalır. PDF için yazdırma ekranında “PDF olarak kaydet”i seç.</p>';
    var olc = function () { Array.prototype.forEach.call(document.querySelectorAll('.toplu .sayfa'), function (s) { s.dataset.taban = s.style.zoom = Math.min(1, s.parentNode.clientWidth / (s.classList.contains('yatay-sayfa') ? 1123 : 794)); }); };
    olc();
    var docx = function () { return Docx.toBase64(Docx.make(parcalar.map(function (x) { return x.bl; }), true, sayfaNo ? { sayfaNo: true } : null)); };
    $('#tPdf').onclick = function () {
      // Bütün parçalar aynı yöndeyse yazdırma o yönde açılır; karışıksa her parça kendi @page kuralıyla basılır
      var yt = parcalar.filter(function (x) { return x.yatay; }).length;
      if (A && A.printPdfYon && (yt === 0 || yt === parcalar.length)) A.printPdfYon(ad, yt > 0); else if (A) A.printPdf(ad); else window.print();
    };
    $('#tWord').onclick = function () { var d = docx(); if (!A) return App.dosyaIndir(ad + '.docx', d, MIME); A.saveFile(ad + '.docx', d, MIME); setTimeout(function () { A.openFile(ad + '.docx', d, MIME); }, 400); };
    $('#tPay').onclick = function () { var d = docx(); if (A) A.shareFile(ad + '.docx', d, MIME); else App.dosyaIndir(ad + '.docx', d, MIME); };
  }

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
      // Toplu dosyada _icerik: [{a: ad, s: sayfa no ya da "Basılı"}]; tek başına kapakta durum listesinden
      var l = v._icerik ? v._icerik.map(function (a) { return typeof a === 'string' ? { x: { a: a }, d: { d: 'hazir' } } : { x: { a: a.a }, d: { d: 'hazir' }, s: a.s }; }) :
        (App.dosyaDurumu ? App.dosyaDurumu() : []).filter(function (o) { return o.d.d !== 'gerekmez'; });
      var sayfa = l.some(function (o) { return o.s != null; });
      var goster = !sayfa && v.durumGoster === 'Evet, yazsın', rows = [sayfa ? ['S.No', 'Evrak', 'Sayfa'] : goster ? ['S.No', 'Evrak', 'Durum'] : ['S.No', 'Evrak']];
      l.forEach(function (o, i) { var r = [String(i + 1), o.x.a]; if (sayfa) r.push(String(o.s != null ? o.s : '')); else if (goster) r.push(o.d.d === 'hazir' ? 'Var' : o.d.d === 'zamani' ? 'Zamanı gelmedi' : 'Eksik'); rows.push(r); });
      var sinif = Y.siniflar(p).join(', ');
      return [
        { t: 'bosluk' },
        { t: 'baslik', m: Y.bos(p.egitimYili, '20...-20...') + ' EĞİTİM-ÖĞRETİM YILI\n' + Y.U(Y.bos(p.okul, 'OKUL ADI')) + '\n\n' + Y.U(v.baslik || 'ÖĞRETMEN DOSYASI') },
        { t: 'bosluk' },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [['Adı Soyadı', Y.bos(p.ogretmen)], ['Branşı', Y.bos(p.brans)], ['Sınıfları', Y.bos(sinif)], ['Rehber öğretmeni olduğu sınıf', Y.bos(p.rehberSinif, '-')], ['Okul müdürü', Y.bos(p.mudur)]] },
        { t: 'bas2', m: 'İÇİNDEKİLER' },
        { t: 'tablo', bas: true, g: sayfa ? [10, 72, 18] : goster ? [10, 65, 25] : [10, 90], s: rows }
      ];
    }
  });
})();
