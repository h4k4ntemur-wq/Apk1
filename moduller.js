/* Ana menü, yıllık plan, defter doldur, sınıf işlemleri ve araçlar */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  App.ekranlar = App.ekranlar || {};
  var E = App.ekranlar;
  var Y = Sablonlar.yardimci;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var f = function (id) { return '#/form/' + id + '/yeni'; };

  // ---------------- Gruplar ----------------
  var GRUPLAR = {
    iyep: { ad: 'İYEP', ids: ['iyep-ders-plan', 'iyep-veli-izin', 'iyep-plan'] },
    bep: { ad: 'BEP Planları', ids: ['bep-plan', 'kaba-degerlendirme', 'destek-odasi'] },
    kulup: { ad: 'Kulüp Evrakları', ids: ['kulup-liste', 'kulup-plan', 'kulup-toplanti', 'kulup-aylik', 'kulup-rapor'] },
    veli: { ad: 'Veli Toplantı Tutanakları', ids: ['veli-toplanti', 'veli-katilim'] },
    aday: { ad: 'Aday Öğretmenlik Dosyası', ids: ['aday-kapak', 'aday-gozlem', 'aday-etkinlik', 'gunluk-plan'] },
    rehberlik: { ad: 'Rehberlik Raporları', ids: ['rehberlik-plan', 'rehberlik-rapor', 'risk-haritasi', 'okul-rehberlik-programi', 'riba-rapor', 'okul-risk-haritasi'] },
    gorusme: { ad: 'Görüşme Formları', ids: ['veli-gorusme', 'ogrenci-gorusme', 'ev-ziyareti'] },
    dilekce: { ad: 'Dilekçeler', kat: 'Dilekçeler' },
    diger: { ad: 'Diğer Evraklar', ids: ['nobet-cizelgesi', 'nobet-raporu', 'gezi-plani', 'gezi-izin', 'toplum-hizmeti', 'toren-programi', 'koordinator-ziyaret', 'staj-devam', 'deney-foyu', 'lab-talimat', 'ezber-takip', 'cami-uygulama', 'ev-ziyareti'] },
    sinav: { ad: 'Sınav ve Karne', ids: ['yazili-sinav', 'karne-gorusu'] },
    okuloncesi: { ad: 'Okul Öncesi Planları', ids: ['oo-aylik-plan', 'oo-gunluk-plan', 'oo-beceri-raporu'] },
    degerler: { ad: 'Değerler Eğitimi', kat: 'Değerler Eğitimi' },
    rehberlikArac: { ad: 'Rehberlik Araçları', ids: ['ogrenci-bilgi', 'risk-haritasi', 'ogrenci-gorusme', 'veli-gorusme'] }
  };
  var g = function (k) { return '#/grup/' + k; };

  App.menu = [
    { ad: 'Maarif Evrakları', ogeler: [
      { ik: 'rapor', ad: 'Aylık Maarif Raporları', git: f('aylik-rapor') },
      { ik: 'okul', ad: 'Okul Temelli Planlama', git: f('okul-temelli') },
      { ik: 'etkinlik', ad: 'Sosyal Etkinlik', git: f('sosyal-etkinlik') }] },
    { ad: 'Planlar', ogeler: [
      { ik: 'yillik', ad: 'Yıllık Plan', alt: '2026-2027 haftalarına göre otomatik', git: f('yillik-plan') },
      { ik: 'gunluk', ad: 'Okul Öncesi Planları', alt: 'Aylık plan, günlük plan, beceri edinim raporu', git: g('okuloncesi'), kt: ['okuloncesi'] },
      { ik: 'gunluk', ad: 'Günlük Plan', alt: 'Maarif Modeli ders planı', git: f('gunluk-plan'), ktDegil: ['okuloncesi'] },
      { ik: 'gunluk', ad: 'Birleştirilmiş Sınıf Günlük Planı', git: f('birlesik-gunluk'), kt: ['ilkokul'] },
      { ik: 'ampul', ad: 'Günün Etkinlikleri', alt: 'İlkokul 1-4: günlük plana göre etkinlik önerileri', git: '#/etkinlik', kt: ['ilkokul', 'ozel'] },
      { ik: 'defter', ad: 'Defter Doldur', alt: 'e-Okul ders defteri için haftalık metin', git: '#/defter' },
      { ik: 'kitap', ad: 'DYK Planı', git: f('dyk-plan'), ktDegil: ['okuloncesi', 'ilkokul', 'rehberlik'] },
      { ik: 'yapboz', ad: 'İYEP', alt: 'Tema ve günlük ders planı, öğrenci takip', git: g('iyep'), kt: ['ilkokul'] },
      { ik: 'kalp', ad: 'BEP Planları', git: g('bep') },
      { ik: 'roket', ad: 'ZEP Planları', git: f('zep-plan') },
      { ik: 'kupa', ad: 'Egzersiz Planları', git: f('egzersiz-plan') }] },
    { ad: 'Evraklar', ogeler: [
      { ik: 'klasor', ad: 'Öğretmen Dosyası', alt: 'Kontrol listesi; eksikleri asistanla hazırla', git: '#/dosya' },
      { ik: 'bayrak', ad: 'Belirli Gün ve Haftalar', alt: 'Program, etkinlik planı ve raporu', git: '#/gunler' },
      { ik: 'zumre', ad: 'Zümre Tutanakları', git: f('zumre') },
      { ik: 'bayrak', ad: 'Kulüp Evrakları', git: g('kulup') },
      { ik: 'hedef', ad: 'ŞÖK Tutanakları', git: f('sok'), ktDegil: ['okuloncesi', 'ilkokul'] },
      { ik: 'veli', ad: 'Veli Toplantı Tutanakları', git: g('veli') },
      { ik: 'kalp', ad: 'Değerler Eğitimi', alt: 'Yıllık plan, aylık rapor, veli mektubu, anket', git: g('degerler') },
      { ik: 'fidan', ad: 'Aday Öğretmenlik Dosyası', git: g('aday') },
      { ik: 'pusula', ad: 'Rehberlik Raporları', git: g('rehberlik') },
      { ik: 'sohbet', ad: 'Görüşme Formları', git: g('gorusme') },
      { ik: 'kalem', ad: 'Dilekçeler', git: g('dilekce') },
      { ik: 'klasor', ad: 'Diğer Evraklar', git: g('diger') }] },
    { ad: 'Sınıf İşlemleri', ogeler: [
      { ik: 'sinif', ad: 'Sınıflar', alt: 'Sınıf ve öğrenci listeleri', git: '#/siniflar' },
      { ik: 'onay', ad: 'Öğrenci Kontrol', alt: 'Ödev, defter, materyal kontrolü', git: '#/cizelge/kontrol' },
      { ik: 'rozet', ad: 'Deneme & Quiz & Sözlü Takip', git: '#/cizelge/puan', ktDegil: ['okuloncesi'] },
      { ik: 'kulaklik', ad: 'Yazılı Konuşma Dinleme Ortalaması', git: '#/cizelge/dil', ktDegil: ['okuloncesi'] },
      { ik: 'zar', ad: 'Rastgele Öğrenci Seçici', git: '#/rastgele' },
      { ik: 'olcek', ad: 'Süreç Değerlendirme Ölçekleri', git: f('surec-olcek') },
      { ik: 'kalem', ad: 'Yazılı Sınav ve Karne Görüşü', alt: 'Sınav kâğıdı, cevap anahtarı, konu soru dağılımı', git: g('sinav'), ktDegil: ['okuloncesi'] },
      { ik: 'sinif', ad: 'Oturma Planı', git: f('oturma-plani') },
      { ik: 'grafik', ad: 'Sınav Analizi', git: '#/sinav', ktDegil: ['okuloncesi', 'ilkokul'], ortaSinifAcar: true },
      { ik: 'kupa', ad: 'Performans ve Proje Takibi', alt: 'Konu, veriliş ve teslim tarihi, puan', git: '#/gorev', ktDegil: ['okuloncesi'] },
      { ik: 'grafik', ad: 'Gelişim Raporu Yardımcısı', alt: 'Ünite sonu e-Okul gelişim raporu', git: '#/gelisim', ktDegil: ['okuloncesi'] },
      { ik: 'pusula', ad: 'Rehberlik Araçları', git: g('rehberlikArac') },
      { ik: 'tara', ad: 'Optik Okuma' }] },
    { ad: 'Takvim ve Diğer', ogeler: [
      { ik: 'program', ad: 'Ders Programım', git: '#/program' },
      { ik: 'buyutec', ad: 'Müfettiş Geliyor', alt: 'Evrak kontrol listesi', git: f('mufettis') },
      { ik: 'takvim', ad: 'Akademik Takvim ve Ajandam', alt: 'MEB 2026-2027 çalışma takvimi, kendi notların ve hatırlatmaların', git: '#/takvim' },
      { ik: 'ampul', ad: 'Proje Asistanı', git: f('proje-asistani') },
      { ik: 'hesap', ad: 'Ek Ders Hesapla', git: '#/ekders' }] }
  ];

  E.grup = function (p) {
    var gr = GRUPLAR[p[1]]; if (!gr) return App.git('#/');
    App.ust(gr.ad, true);
    var kt = Sablonlar.yardimci.kademeTur(App.profil ? App.profil() : {});
    // Okul öncesinde günlük plan, okul öncesi günlük planıdır
    var list = gr.kat ? Sablonlar.liste.filter(function (s) { return s.kat === gr.kat; }) : gr.ids.map(function (id) { return Sablonlar.bul(kt === 'okuloncesi' && id === 'gunluk-plan' ? 'oo-gunluk-plan' : id); }).filter(Boolean);
    var pr = App.profil ? App.profil() : {};
    list = list.filter(function (s) { return Y.sablonUygun(s, pr); });
    var satir = function (s) { return '<a class="satir" href="' + f(s.id) + '">' + App.ikon(s.kat) + '<span class="ad">' + App.esc(s.ad) + (s.acik ? '<small>' + App.esc(s.acik) + '</small>' : '') + '</span>' + App.CHEV + '</a>'; };
    // Dilekçeler açılır başlıklarda (İzinler, Okul İşleri, Belge, Adres ve Tayin, Askerlik); başlıksız olanlar en altta. Açık başlık geri dönünce açık kalır
    if (list.some(function (s) { return s.klasor; })) {
      var acik = okuG('oe_grup_acik', {}), kl = [];
      list.forEach(function (s) { if (s.klasor && kl.indexOf(s.klasor) < 0) kl.push(s.klasor); });
      var KS = window.DILEKCE_KLASOR_SIRA || [], ks = function (k) { var i = KS.indexOf(k); return i < 0 ? 99 : i; };
      kl.sort(function (a, b) { return ks(a) - ks(b); });
      $('#icerik').innerHTML = kl.map(function (k) {
        var ic = list.filter(function (s) { return s.klasor === k; }), alt = '';
        return '<details class="dosya-aile grup-klasor" data-klasor="' + App.esc(k) + '"' + (acik[k] ? ' open' : '') + '><summary><span class="ad">' + App.esc(k) + '<small>' + ic.length + ' dilekçe</small></span><i class="ok">▾</i></summary><div class="liste">' +
          ic.map(function (s) { var h = s.alt && s.alt !== alt ? '<div class="bolum alt-bolum">' + App.esc(s.alt) + '</div>' : ''; alt = s.alt || ''; return h + satir(s); }).join('') + '</div></details>';
      }).join('') + '<div class="liste">' + list.filter(function (s) { return !s.klasor; }).map(satir).join('') + '</div>';
      Array.prototype.forEach.call(document.querySelectorAll('.grup-klasor'), function (d) { d.addEventListener('toggle', function () { var a = okuG('oe_grup_acik', {}); a[d.getAttribute('data-klasor')] = d.open; App.yaz('oe_grup_acik', a); }); });
      return;
    }
    $('#icerik').innerHTML = '<div class="liste">' + list.map(satir).join('') + '</div>';
  };

  // ---------------- Kazanım / öğretim programları ----------------
  var DERSLER = {
    1: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Görsel Sanatlar', 'Müzik', 'Oyun ve Fiziki Etkinlikler', 'Serbest Etkinlikler'],
    2: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'İngilizce', 'Görsel Sanatlar', 'Müzik', 'Oyun ve Fiziki Etkinlikler'],
    3: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'İngilizce', 'Görsel Sanatlar', 'Müzik', 'Oyun ve Fiziki Etkinlikler'],
    4: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İnsan Hakları, Yurttaşlık ve Demokrasi', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Trafik Güvenliği', 'Görsel Sanatlar', 'Müzik', 'Oyun ve Fiziki Etkinlikler'],
    5: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Bilişim Teknolojileri ve Yazılım', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik'],
    6: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Bilişim Teknolojileri ve Yazılım', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik'],
    7: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Teknoloji ve Tasarım', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik'],
    8: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Teknoloji ve Tasarım', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar', 'Müzik'],
    9: ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar / Müzik', 'Sağlık Bilgisi ve Trafik Kültürü'],
    10: ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Beden Eğitimi ve Spor', 'Görsel Sanatlar / Müzik'],
    11: ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Beden Eğitimi ve Spor'],
    12: ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Coğrafya', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Beden Eğitimi ve Spor']
  };
  E.kazanim = function (p) {
    var sn = parseInt(p[1], 10) || 1;
    App.ust(sn + '. sınıf', true);
    var l = window.MEB_PLAN_LISTE || {}, mebVar = {};
    Object.keys(l).forEach(function (d) { if (l[d][String(sn)]) mebVar[d] = true; });
    var dersler = (DERSLER[sn] || []).slice();
    Object.keys(mebVar).forEach(function (d) { if (dersler.indexOf(d) < 0) dersler.push(d); });
    dersler = dersler.filter(function (d) { return !(d === 'Beden Eğitimi ve Spor' && mebVar['Beden Eğitimi ve Oyun'] && sn < 5) && !(d === 'Oyun ve Fiziki Etkinlikler' && mebVar['Beden Eğitimi ve Oyun']); });
    var html = '<p class="acik">MEB 2026-2027 çerçeve yıllık planı olan derslerde plan tek dokunuşla hazırlanır; öğrenme çıktıları, süreç bileşenleri, ölçme-değerlendirme, değerler ve belirli gün ve haftalar dahil.</p><div class="liste">';
    dersler.forEach(function (d) {
      var on = encodeURIComponent(JSON.stringify({ ders: d, sinif: sn + '. sınıf', kaynak: mebVar[d] ? 'MEB çerçeve planı' : 'Kendi temalarım' }));
      html += '<a class="satir" href="#/form/yillik-plan/yeni/' + on + '">' + App.ikon('Planlar') + '<span class="ad">' + App.esc(d) +
        '<small>' + (mebVar[d] ? 'MEB çerçeve planı hazır' : 'Kendi temalarınla plan') + '</small></span>' + App.CHEV + '</a>';
    });
    html += '</div><div class="yanyana"><a class="dugme ikincil" href="https://tymm.meb.gov.tr/ogretim-programlari">Öğretim programları</a><a class="dugme ikincil" href="https://tymm.meb.gov.tr/taslak-cerceve-planlari">Çerçeve planlar</a></div>' +
      '<p class="ipucu">Kaynak: tymm.meb.gov.tr taslak çerçeve yıllık planları (2026-2027). Lise planları Anadolu lisesi sürümüdür.</p>';
    $('#icerik').innerHTML = html;
  };

  // ---------------- Okul haftaları (2026-2027) ----------------
  var TATIL = [
    { b: '2026-11-16', ad: '1. DÖNEM ARA TATİLİ' }, { b: '2027-01-25', ad: 'YARIYIL TATİLİ' }, { b: '2027-02-01', ad: 'YARIYIL TATİLİ' },
    { b: '2027-03-08', ad: '2. DÖNEM ARA TATİLİ' }
  ];
  var OZEL_GUN = [
    { d: '2026-10-29', ad: '29 Ekim Cumhuriyet Bayramı' }, { d: '2026-11-10', ad: '10 Kasım Atatürk’ü Anma' },
    { d: '2027-01-01', ad: '1 Ocak Yılbaşı tatili' }, { d: '2027-01-22', ad: '1. dönem sonu' }, { d: '2027-03-12', ad: '12 Mart İstiklal Marşı’nın Kabulü' },
    { d: '2027-03-18', ad: '18 Mart Çanakkale Zaferi' }, { d: '2027-04-23', ad: '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı' },
    { d: '2027-05-01', ad: '1 Mayıs' }, { d: '2027-05-16', ad: 'Kurban Bayramı (tahmini 16-19 Mayıs)' }, { d: '2027-05-19', ad: '19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramı' }
  ];
  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // MEB plan satırındaki hafta etiketinden haftanın başladığı gün: "3. Hafta: 28 Eylül-2 Ekim" → 2026-09-28
  var AYLAR = { 'ocak': 1, 'şubat': 2, 'mart': 3, 'nisan': 4, 'mayıs': 5, 'haziran': 6, 'eylül': 9, 'eylü': 9, 'ekim': 10, 'kasım': 11, 'aralık': 12,
    'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'januar': 1, 'februar': 2, 'märz': 3, 'mai': 5, 'juni': 6, 'oktober': 10, 'nowember': 11, 'dezember': 12, 'dezemeber': 12 };
  var AY_RE = '(' + Object.keys(AYLAR).sort(function (a, b) { return b.length - a.length; }).join('|') + ')';
  function haftaTarihi(l) {
    l = String(l || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
    if (/bayram|okul temell|tatil/.test(l)) return null;
    var m = l.match(new RegExp('(\\d{1,2})\\.?\\s*' + AY_RE + '?\\s*[-–/]?\\s*(\\d{1,2})\\.?\\s*' + AY_RE)), ay, gun;
    if (m) { ay = AYLAR[m[2] || m[4]]; gun = +m[1]; }
    else { m = l.match(/(\d{1,2})[.\/](\d{1,2})(?:[.\/]\d{2,4})?\s*[-–]/); if (!m) return null; ay = +m[2]; gun = +m[1]; }
    if (!ay || gun < 1 || gun > 31) return null;
    return (ay >= 8 ? 2026 : 2027) + '-' + String(ay).padStart(2, '0') + '-' + String(gun).padStart(2, '0');
  }
  function dipnotSatiri(w) { return /^\s*\*?\s*(bu yıllık plan|hafta\s*$)/i.test(w.hafta || '') && !w.cikti; }
  function okulHaftalari() {
    var out = [], d = new Date('2026-09-14T00:00:00'), son = new Date('2027-06-25T00:00:00'), n = 0;
    while (d <= son) {
      var bas = iso(d), cuma = new Date(d.getTime() + 4 * 86400000), bit = iso(cuma);
      var tatil = TATIL.filter(function (t) { return t.b === bas; })[0];
      var notlar = OZEL_GUN.filter(function (o) { return o.d >= bas && o.d <= bit; }).map(function (o) { return o.ad; });
      if (!tatil) n++;
      out.push({ bas: bas, bit: bit, ay: AY[d.getMonth()], no: tatil ? null : n, tatil: tatil ? tatil.ad : null, not: notlar.join(', ') });
      d = new Date(d.getTime() + 7 * 86400000);
    }
    return out;
  }
  App.okulHaftalari = okulHaftalari;
  function kisaTarih(a) { return Y.tarih(a).slice(0, 5); }


  // ---------------- MEB çerçeve planları ----------------
  window.MEB_PLAN = window.MEB_PLAN || {};
  // Branş / ders adını MEB plan listesindeki adla eşleştir (ör. "Bilişim Teknolojileri" -> "Bilişim Teknolojileri ve Yazılım")
  var DERS_TAKMA = {
    'bilişim teknolojileri': 'Bilişim Teknolojileri ve Yazılım', 'bilgisayar': 'Bilişim Teknolojileri ve Yazılım',
    'beden eğitimi': 'Beden Eğitimi ve Spor', 'inkılap tarihi': 'T.C. İnkılap Tarihi ve Atatürkçülük',
    'edebiyat': 'Türk Dili ve Edebiyatı', 'fen': 'Fen Bilimleri', 'sosyal': 'Sosyal Bilgiler', 'resim': 'Görsel Sanatlar',
    'teknoloji tasarım': 'Teknoloji ve Tasarım', 'insan hakları': 'İnsan Hakları, Vatandaşlık ve Demokrasi'
  };
  function kucuk(x) { return String(x || '').normalize('NFC').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); }
  function dersEslestir(ders, g) {
    var l = window.MEB_PLAN_LISTE || {}, dn = kucuk(ders);
    if (!dn) return null;
    var adaylar = Object.keys(l).filter(function (k) { return !g || l[k][g]; });
    var tam = adaylar.filter(function (k) { return kucuk(k) === dn; })[0];
    if (tam) return tam;
    if (DERS_TAKMA[dn] && adaylar.indexOf(DERS_TAKMA[dn]) >= 0) return DERS_TAKMA[dn];
    if (/^beden eğitimi/.test(dn) && !(window.dersKatalogBul && window.dersKatalogBul(String(ders).trim()))) { var be = adaylar.filter(function (k) { return /^beden eğitimi/i.test(k); })[0]; if (be) return be; }
    // Lise 11-12 seçmeli dersleri MEB'in 11-12. sınıf planlarını kullanır
    var sec = dn.match(/^seçmeli (.+)$/);
    if (sec && (!g || +g >= 11)) { var sk = adaylar.filter(function (k) { return kucuk(k) === sec[1]; })[0]; if (sk) return sk; }
    return null;
  }
  App.dersEslestir = function (d) { return dersEslestir(d, null) || d; };
  // Dersin okutulduğu sınıf düzeyleri (MEB haftalık ders çizelgeleri)
  function ar(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
  var DERS_SINIF = {
    'Türkçe': ar(1, 8), 'Matematik': ar(1, 12), 'Hayat Bilgisi': ar(1, 3), 'Fen Bilimleri': ar(3, 8), 'Sosyal Bilgiler': ar(4, 7),
    'İngilizce': ar(2, 12), 'Din Kültürü ve Ahlak Bilgisi': ar(4, 12), 'İnsan Hakları, Vatandaşlık ve Demokrasi': [4], 'Beden Eğitimi ve Oyun': ar(1, 4),
    'Görsel Sanatlar': ar(1, 12), 'Müzik': ar(1, 12), 'Trafik Güvenliği': [4], 'Oyun ve Fiziki Etkinlikler': ar(1, 4), 'Serbest Etkinlikler': ar(1, 4),
    'T.C. İnkılap Tarihi ve Atatürkçülük': [8, 12], 'Almanca': ar(5, 12), 'Fransızca': ar(9, 12), 'Arapça': ar(5, 12), 'Beden Eğitimi ve Spor': ar(5, 12),
    'Teknoloji ve Tasarım': [7, 8], 'Bilişim Teknolojileri ve Yazılım': ar(5, 8), 'Kur’an-ı Kerim': ar(5, 12), 'Peygamberimizin Hayatı': ar(5, 12),
    'Temel Dinî Bilgiler': ar(5, 12), 'Mantık': [5, 6, 7, 8, 11, 12], 'Türk Dili ve Edebiyatı': ar(9, 12), 'Temel Matematik': [11, 12],
    'Fizik': ar(9, 12), 'Kimya': ar(9, 12), 'Biyoloji': ar(9, 12), 'Tarih': ar(9, 12), 'Coğrafya': ar(9, 12), 'Felsefe': [10, 11],
    'Çağdaş Türk ve Dünya Tarihi': [12], 'Psikoloji': [11, 12], 'Sosyoloji': [11, 12], 'Sağlık Bilgisi ve Trafik Kültürü': ar(9, 12),
    'Bilgisayar Bilimi': ar(9, 12), 'Rehberlik ve Yönlendirme': ar(9, 12), 'Proje Hazırlama': ar(9, 12), 'Astronomi ve Uzay Bilimleri': ar(9, 12), 'Girişimcilik': ar(9, 12)
  };
  var KADEME_SINIF = { 'İlkokul': ar(1, 4), 'Ortaokul': ar(5, 8), 'Lise': ar(9, 12), 'Meslek Lisesi': ar(9, 12), 'İmam Hatip': ar(5, 12) };
  App.dersSiniflari = function (ders) {
    if (!ders) return ar(1, 12);
    var ad = dersEslestir(ders, null) || ders, g = [];
    if (/^seçmeli /i.test(ad)) g = [11, 12];
    var kd = window.dersKatalogBul && (window.dersKatalogBul(ad) || window.dersKatalogBul(ders));
    (kd ? kd.s : DERS_SINIF[ad] || []).forEach(function (x) { g.push(x); });
    var pl = (window.MEB_PLAN_LISTE || {})[ad]; if (pl) Object.keys(pl).forEach(function (x) { g.push(+x); });
    if (!g.length) Object.keys(window.KADEMELER || {}).forEach(function (k) {
      var d = (window.KADEMELER[k] || {}).dersler; if (d && d.indexOf(ad) >= 0 && KADEME_SINIF[k]) KADEME_SINIF[k].forEach(function (x) { g.push(x); });
    });
    if (!g.length) return ar(1, 12);
    return g.filter(function (x, i) { return g.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
  };
  function planAnahtar(ders, sinif) {
    // "5 Yaş A" gibi okul öncesi grup adları sınıf düzeyi değildir
    if (/yaş|anasınıf/i.test(String(sinif || ''))) return null;
    var g = String(sinif || '').match(/\d+/); g = g ? g[0] : '';
    var l = window.MEB_PLAN_LISTE || {};
    var ad = dersEslestir(ders, g);
    return ad && l[ad] && l[ad][g] ? l[ad][g] : null;
  }
  function planYukle(key, cb) {
    if (!key || window.MEB_PLAN[key]) return cb();
    var s = document.createElement('script');
    s.src = 'planlar/' + key + '.js';
    s.onload = function () { cb(); };
    s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }
  App.planAnahtar = planAnahtar; App.planYukle = planYukle;
  function mebDersleri() {
    var meb = Object.keys(window.MEB_PLAN_LISTE || {}).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    var pr = App.profil(), benim = [];
    var bE = pr.brans ? dersEslestir(pr.brans, null) : null;
    (bE ? [bE] : []).concat(pr.dersler || []).forEach(function (d) { d = /^seçmeli /i.test(String(d || '').trim()) ? String(d).trim() : App.dersEslestir(d); if (benim.indexOf(d) < 0) benim.push(d); });
    return App.dersGruplari(benim);
  }
  // Ders listesi: önce kendi derslerin, sonra kademene göre zorunlu ve seçmeli dersler, en sonda diğer kademeler
  App.dersGruplari = function (benim) {
    var C = window.DERS_KATALOG || [], pr = App.profil(), K = (window.KADEMELER || {})[pr.kademe] || {};
    var uygun = function (d) { return window.okulTuruUygun(d, pr); };
    var kad = (K.dersler || []).filter(function (d) { return benim.indexOf(d) < 0 && uygun(d); });
    var GEN = ['İlkokul', 'Ortaokul', 'Lise'], kb = function (d) { return window.dersKatalogBul(d) || { t: 'Z', g: 'İlkokul' }; };
    var z = kad.filter(function (d) { var k = kb(d); return k.t === 'Z' && GEN.indexOf(k.g) >= 0; });
    var s = kad.filter(function (d) { var k = kb(d); return k.t !== 'Z' && GEN.indexOf(k.g) >= 0; });
    // Okul türüne özel dersler yalnızca o okul türünde: müzik ve spor okulu, imam hatip (ortaokulda yalnız 5-8. sınıf dersleri)
    var oz = kad.filter(function (d) { return GEN.indexOf(kb(d).g) < 0; });
    var diger = C.filter(function (d) { return uygun(d.ad); }).map(function (d) { return d.ad; }).concat(Object.keys(window.MEB_PLAN_LISTE || {})).filter(function (d, i, a) { return a.indexOf(d) === i; }).filter(function (d) { return benim.indexOf(d) < 0 && kad.indexOf(d) < 0; })
      .sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    var out = [];
    if (benim.length) out.push({ g: 'Derslerim', l: benim });
    if (z.length) out.push({ g: (pr.kademe || 'Kademe') + ' · zorunlu dersler', l: z });
    if (s.length) out.push({ g: (pr.kademe || 'Kademe') + ' · seçmeli dersler', l: s });
    if (oz.length) out.push({ g: 'Okul türüne özel dersler (imam hatip, müzik, spor)', l: oz });
    if (diger.length) out.push({ g: 'Diğer kademelerin dersleri', l: diger });
    return out;
  };

  // PDF'den gelen satır kırıklarını toparlar: cümle ortasında bölünen satırlar birleşir,
  // her kodlu öğrenme çıktısı (ör. ENG.6.1.L1. / COĞ.11.1.1.) kendi satırında başlar
  function toparla(t, kodlu) {
    t = String(t || '');
    t = t.replace(/([^.:;!?\n])\n(?![a-zçğıöşü]\)\s)(?=[a-zçğıöşüâîû“"'(0-9,])/g, '$1 ');
    if (kodlu) t = t.replace(/[ \t]+(?=[A-ZÇĞİÖŞÜ]{2,6}\.\d+\.\d+\.[A-Z]{0,2}\d+\.\s)/g, '\n');
    // MEB tablosunda iki konuyu ayıran tek başına "/" satırları atılır
    return t.replace(/[ \t]{2,}/g, ' ').split('\n').filter(function (l) { return !/^\s*[\/|–-]+\s*$/.test(l); }).join('\n');
  }
  // Kısa planda çok uzun satırları keser (ayrıntılı plan tam metni verir)
  function kisalt(t, n) {
    return String(t || '').split('\n').map(function (l) { if (l.length <= n) return l; var c = l.slice(0, n); var b = c.lastIndexOf(' '); return (b > n * 0.6 ? c.slice(0, b) : c).replace(/[,;:\s]+$/, '') + '…'; }).join('\n');
  }
  // Kısa plan: öğrenme çıktısı ilk geçtiği haftada tam metniyle, sonraki haftalarda yalnızca koduyla yazılır (metin kesilmez)
  function kisaCikti(t, gor) {
    var l = Y.satirlar(ciktiKisa(t)), re = /^([A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*[\dA-Z]+)\.?\s/;
    var kod = l.filter(function (x) { return re.test(x); });
    if (!kod.length) return l.join('\n');
    var tam = [], kisa = [];
    kod.forEach(function (x) { var k = x.match(re)[1]; if (gor[k]) kisa.push(k); else { gor[k] = 1; tam.push(x); } });
    return tam.concat(kisa.length ? [kisa.join(', ')] : []).join('\n');
  }
  function kisaKonu(t, gor) {
    var l = Y.satirlar(t), yeni = l.filter(function (x) { if (gor[x]) return false; gor[x] = 1; return true; });
    return (yeni.length ? yeni : l.slice(0, 1)).join('\n');
  }
  function ciktiKisa(t) {
    // e-Okul için: yalnızca kodlu öğrenme çıktısı satırlarını al (a), b) süreç bileşenlerini atla)
    var l = Y.satirlar(t), out = [];
    l.forEach(function (s) { if (!/^[a-zçğıöşü]\)\s/i.test(s)) out.push(s); });
    return out.join('\n');
  }

  // Her okul haftası için plan satırı üretir: MEB planı veya öğretmenin kendi temaları
  function planSatirlari(v) {
    // "Kendi temalarım" seçili ama tema yazılmamışsa MEB çerçeve planına dönülür (boş defter çıkmasın)
    var kendi = v.kaynak === 'Kendi temalarım' && (v.temalar || []).some(function (t) { return t && String(t.m || '').trim() && !/^1\. hafta konusu\s*\n?\s*2\. hafta konusu$/.test(String(t.m).trim()); });
    var key = kendi ? null : planAnahtar(v.ders, v.sinif);
    var meb = key && window.MEB_PLAN[key];
    var siradaki = [];
    if (meb) {
      meb.forEach(function (w) {
        if (w.tatil || dipnotSatiri(w)) return;
        siradaki.push({ _t: haftaTarihi(w.hafta), _bos: !w.tema && !w.cikti && !w.konu, _otp: !!w.otp || /OKUL TEMELL/i.test(w.hafta || '') || /OKUL TEMELL/i.test(w.tema || '') && !w.cikti, tema: w.otp && !w.cikti ? (String(w.tema || '').split('\n')[0].trim() || 'OKUL TEMELLİ PLANLAMA') : String(w.tema || '').split('\n').filter(function (l, i, a) { return !/^\s*[\/|–-]+\s*$/.test(l) && (!i || l.trim() !== a[i - 1].trim()); }).join('\n'), konu: toparla(w.konu), icerik: toparla(w.cikti, true), surec: toparla(w.surec),
          olcme: w.olcme || '', sdb: w.sdb || '', deger: w.deger || '', okur: w.okur || '', gun: w.gun || '', saat: w.saat || '', otp: !!w.otp, yontem: w.yontem || '' });
      });
    } else {
      (v.temalar || []).forEach(function (t) { Y.satirlar(t.m).forEach(function (l) { siradaki.push({ tema: t.b, icerik: l }); }); });
    }
    var i = 0, haftalar = okulHaftalari();
    // MEB planlarında haftalar tarihli: OTP, bayram ve not satırları araya girip planı kaydırmasın diye tarihe göre eşleştir
    var tarihli = siradaki.filter(function (x) { return x._t; }).length >= 20, son = -1, esle = {};
    if (tarihli) {
      haftalar.forEach(function (h, hi) {
        if (h.tatil) return;
        var b = new Date(h.bas + 'T00:00:00').getTime();
        for (var j = Math.max(0, son + 1); j < siradaki.length; j++) {
          var t = siradaki[j]._t; if (!t) continue;
          var fark = (new Date(t + 'T00:00:00').getTime() - b) / 86400000;
          if (fark >= -3 && fark <= 4) { esle[hi] = j; son = j; return; }
          if (fark > 4) break;
        }
        // tarihi okunamayan satır: bir önceki eşleşmenin hemen ardındaki içerikli satırı al
        var n = son + 1;
        while (n < siradaki.length && (siradaki[n]._otp || siradaki[n]._bos)) n++;
        if (n < siradaki.length && !siradaki[n]._t) { esle[hi] = n; son = n; }
        // MEB planında bu hafta yazılmamışsa (iki hafta tek satırda vb.) önceki haftanın konusu devam eder
        else if (son >= 0) esle[hi] = son;
      });
    } else siradaki = siradaki.filter(function (x) { return !x._bos || x.otp; });
    return haftalar.map(function (h, hi) {
      if (h.tatil) return { h: h, tatil: true };
      var x = (tarihli ? siradaki[esle[hi]] : siradaki[i++]) || {};
      return { h: h, tema: x.tema || '', konu: x.konu || '', icerik: x.icerik || '', surec: x.surec || '', olcme: x.olcme || '', sdb: x.sdb || '',
        deger: x.deger || '', okur: x.okur || '', gun: x.gun || '', saat: x.saat || '', otp: x.otp, meb: !!meb };
    });
  }
  App.planSatirlari = planSatirlari;
  // Günlük plan için: verilen tarihin okul haftasına düşen MEB plan satırı
  App.haftaSatiri = function (v) {
    var key = planAnahtar(v.ders, v.sinif);
    if (!key || !window.MEB_PLAN[key]) return null;
    var d = v.gunu || Y.bugun();
    var satir = planSatirlari({ ders: v.ders, sinif: v.sinif, kaynak: 'MEB çerçeve planı' });
    var bul = null;
    for (var i = 0; i < satir.length; i++) {
      var h = satir[i].h, son = iso(new Date(new Date(h.bas + 'T00:00:00').getTime() + 6 * 86400000));
      if (d <= son && !satir[i].tatil) { bul = satir[i]; break; }
    }
    if (!bul) bul = satir.filter(function (r) { return !r.tatil; }).slice(-1)[0];
    return bul && bul.meb ? bul : null;
  };
  App.ciktiKisa = ciktiKisa;

  var SINIFLAR_12 = ['1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf', '5. sınıf', '6. sınıf', '7. sınıf', '8. sınıf', '9. sınıf', '10. sınıf', '11. sınıf', '12. sınıf'];
  // Okul öncesinde sınıf düzeyi yerine yaş grubu ("5 Yaş A" 5. sınıf sayılmaz)
  var OO_YAS = ['3 yaş grubu', '4 yaş grubu', '5 yaş grubu', 'Karma yaş grubu'];
  // Okul öncesi öğretmeni başka kademenin dersini seçerse sınıflar o dersin sınıflarıdır, yaş grubu değil
  function ooYas(p, v) { return Y.kademeTur(p) === 'okuloncesi' && (!v || !v.ders || /okul öncesi|okulöncesi/i.test(v.ders)); }
  Sablonlar.ekle({
    id: 'yillik-plan', kat: 'Planlar', ad: 'Yıllık Plan',
    // Planlı Yürütülme Yönergesi: okul öncesinde aylık plan (md. 4), BEP hazırlanan özel eğitimde ayrıca yıllık plan yok (md. 9/2)
    uyari: function (v, p) {
      var kt = Y.kademeTur(p);
      if (kt === 'okuloncesi') return 'Okul öncesinde yıllık plan hazırlanmaz; aylık eğitim planı ve günlük eğitim akışı hazırlanır. Aylık planı Okul Öncesi bölümünden hazırla.';
      if (kt === 'ozel') return 'BEP hazırlanan özel eğitim okul ve sınıflarında ayrıca yıllık plan hazırlanmaz. Öğrencinin BEP’ini Planlar bölümünden hazırla.';
      return null;
    },
    acik: 'Ders ve sınıfı seç: MEB’in 2026-2027 Maarif Modeli çerçeve yıllık planı (öğrenme çıktıları, süreç bileşenleri, ölçme, değerler, belirli gün ve haftalar) okul bilgilerinle hazır gelir. Planı olmayan dersler için “Kendi temalarım” seçeneğini kullan.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'secim', serbest: true, se: mebDersleri, v: function (p) { if (/^sınıf/i.test(String(p.brans || '').trim()) && (Y.kademeKucuk(p) || Y.kademeTur(p) === 'ozel')) return 'Türkçe'; return p.brans ? (/^seçmeli /i.test(p.brans) ? p.brans : (App.bransDersi ? App.bransDersi(p) : App.dersEslestir(p.brans))) : ''; } },
      { k: 'sinif', l: 'Sınıf düzeyi', tip: 'secim', se: function (p, v) { if (ooYas(p, v)) return OO_YAS; return (App.gecerliSiniflar || App.dersSiniflari)(v && v.ders).map(function (g) { return g + '. sınıf'; }); }, v: function (p, v) { if (ooYas(p, v)) { var y = (Y.siniflar(p)[0] || '').match(/(\d)\s*ya[şs]/i); return y ? y[1] + ' yaş grubu' : OO_YAS[2]; } var g = (App.gecerliSiniflar || App.dersSiniflari)(v.ders), m = Y.siniflar(p).map(function (x) { return +(x.match(/\d+/) || [0])[0]; }).filter(function (x) { return g.indexOf(x) >= 0; })[0]; return (m || g[0]) + '. sınıf'; } },
      { k: 'kaynak', l: 'Plan içeriği', tip: 'secim', bagli: ['ders', 'sinif'],
        se: function (p, v) { return v && v.ders && v.sinif && !planAnahtar(v.ders, v.sinif) ? ['Kendi temalarım'] : ['MEB çerçeve planı', 'Kendi temalarım']; },
        v: function (p, v) { return v && v.ders && v.sinif && !planAnahtar(v.ders, v.sinif) ? 'Kendi temalarım' : 'MEB çerçeve planı'; } },
      { k: 'ayrinti', l: 'Tabloda gösterilecekler', tip: 'secim', se: ['Kısa plan (yazdırmaya uygun)', 'Ayrıntılı plan (süreç bileşenleri dahil)'], v: 'Kısa plan (yazdırmaya uygun)' },
      { k: 'temalar', l: 'Kendi temaların (başlık: tema, açıklama: her satır bir haftanın konusu)', goster: function (v) { return v.kaynak === 'Kendi temalarım'; }, tip: 'maddeler', baslikEtiketi: 'Tema / ünite adı', v: [
        { b: '1. Tema', m: '1. hafta konusu\n2. hafta konusu' }] },
      { k: 'zumre', l: 'Zümre öğretmenleri (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return Y.zumreListesi(p); } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: '2026-09-14' }
    ],
    hazirla: function (v, cb) { planYukle(planAnahtar(v.ders, v.sinif), cb); },
    olustur: function (v, p) {
      var satir = planSatirlari(v), meb = satir.some(function (r) { return r.meb; });
      var tam = /^(Tam|Ayrıntılı)/.test(v.ayrinti || '');
      var rows, g;
      if (meb && !tam) {
        rows = [['Ay', 'Hafta', 'Saat', 'Tema / Ünite', 'Konu', 'Öğrenme Çıktıları', 'Belirli Gün ve Haftalar']];
        g = [7, 10, 5, 16, 18, 32, 12];
      } else if (meb) {
        rows = [['Ay', 'Hafta', 'Saat', 'Tema / Ünite', 'Konu (İçerik Çerçevesi)', 'Öğrenme Çıktıları ve Süreç Bileşenleri', 'Ölçme ve Değerlendirme', 'Programlar Arası Bileşenler', 'Belirli Gün ve Haftalar']];
        g = [6, 8, 4, 11, 12, 27, 11, 12, 9];
      } else {
        rows = [['Ay', 'Hafta', 'Saat', 'Tema / Ünite', 'Öğrenme Çıktıları / Konular', 'Belirli Gün ve Haftalar']];
        g = [8, 12, 5, 20, 35, 20];
      }
      var gorKod = {}, gorKonu = {};
      var oncekiAy = '', toplam = 0, bos = 0, sonOlcme = null, sonPa = null, sonKonu = null, sonCikti = null;
      satir.forEach(function (r) {
        var ay = r.h.ay === oncekiAy ? '' : r.h.ay; oncekiAy = r.h.ay;
        var hafta = (r.h.no ? r.h.no + '. hafta\n' : '') + kisaTarih(r.h.bas) + '-' + kisaTarih(r.h.bit);
        if (r.tatil) { rows.push(meb ? (tam ? [ay, hafta, '', r.h.tatil, '', '', '', '', ''] : [ay, hafta, '', r.h.tatil, '', '', '']) : [ay, hafta, '', r.h.tatil, '', '']); return; }
        toplam++; if (!r.icerik && !r.otp) bos++;
        // MEB planındaki belirli gün ile takvimdeki tatil notu aynı günü iki kez yazmasın
        var gun = [r.gun, r.h.not].filter(Boolean).join('\n').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean)
          .reduce(function (a, x) { if (/^\(.*\)$/.test(x) && a.length) a[a.length - 1] += ' ' + x; else a.push(x); return a; }, []);
        var gn = function (x) { return x.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9]+/g, ' ').trim(); };
        gun = gun.filter(function (x, i) { var a = gn(x); return a && !gun.some(function (y, j) { var b = gn(y); return j !== i && b.indexOf(a) >= 0 && (b !== a || j < i); }); }).join('\n');
        if (meb) {
          var pa = [r.sdb, r.deger, r.okur].filter(Boolean).join('\n');
          var olc = r.olcme === sonOlcme ? '' : r.olcme; sonOlcme = r.olcme;
          var pa2 = pa === sonPa ? '' : pa; sonPa = pa;
          // MEB planında bir tema birkaç haftaya yayılır: aynı içerik her hafta tekrar yazılmaz
          var ck = tam ? [r.icerik, r.surec].filter(Boolean).join('\n') : kisaCikti(r.icerik, gorKod);
          var konuK = tam ? r.konu : kisaKonu(r.konu, gorKonu);
          var ayni = r.konu && r.konu === sonKonu && r.icerik === sonCikti; sonKonu = r.konu; sonCikti = r.icerik;
          var dv = '(Önceki haftanın devamı)';
          rows.push(tam ? [ay, hafta, r.saat, r.tema, ayni ? dv : r.konu, ayni ? dv : ck, olc, pa2, gun] : [ay, hafta, r.saat, r.tema, ayni ? dv : konuK, ayni ? dv : ck, gun]);
        } else {
          rows.push([ay, hafta, '', r.tema, r.icerik, gun]);
        }
      });
      var bl = [
        { t: 'ayar', yatay: true },
        { t: 'baslik', m: Y.ustBaslik(p, Y.bos(v.ders, '') + (secmeliMi(v.ders) && !/seçmeli/i.test(v.ders || '') ? ' (seçmeli)' : '') + (/okul öncesi/i.test(v.ders || '') ? ' ' : ' dersi ') + Y.bos(v.sinif, '') + ' yıllık planı') },
        { t: 'tablo', bas: true, g: g, s: rows, sz: 14 }
      ];
      bl.push({ t: 'p', m: 'Toplam ' + toplam + ' eğitim-öğretim haftası. ' + (meb
        ? 'Bu plan, Millî Eğitim Bakanlığı Türkiye Yüzyılı Maarif Modeli 2026-2027 taslak çerçeve yıllık planı esas alınarak hazırlanmıştır. Okul temelli planlama haftalarındaki çalışmalar zümre öğretmenler kurulunca belirlenir.'
        : 'Bu plan Türkiye Yüzyılı Maarif Modeli öğretim programı esas alınarak hazırlanmıştır.') });
      if (!meb && v.kaynak !== 'Kendi temalarım') bl.push({ t: 'p', m: 'Not: MEB bu ders ve sınıf için yıllık plan ya da öğretim programı yayımlamadığından plan içeriği gelmedi; formda “Kendi temalarım” bölümüne temaları yazarak planı doldurabilirsiniz.', b: true });
      bl.push({ t: 'imza', k: Y.kisiler(v.zumre), kolon: 4 }, Y.onay(p, v.tarih));
      return bl;
    }
  });

  function secmeliMi(d) {
    var n = String(d || '').toLocaleLowerCase('tr-TR');
    return /^seçmeli/.test(n) || (window.DERS_KATALOG || []).some(function (x) { return x.t === 'S' && x.ad.toLocaleLowerCase('tr-TR') === n; });
  }
  App.secmeliMi = secmeliMi;
  // ---------------- Defter doldur ----------------
  E.defter = function (p) {
    App.ust('Defter Doldur', true);
    // Liste yalnızca profildeki ders ve sınıf düzeylerinden kurulur; kayıtlı plan yoksa MEB planı kullanılır
    var liste = (App.yillikListesi ? App.yillikListesi() : []).map(function (x) {
      var dv = x.kayit ? x.kayit.degerler : { ders: x.ders, sinif: x.g ? x.g + '. sınıf' : '', kaynak: 'MEB çerçeve planı' };
      return { ders: x.ders, g: x.g, kayit: x.kayit, dv: dv };
    });
    var Pr = App.profil() || {};
    if (Y.kademeTur(Pr) === 'ilkokul' && !liste.some(function (x) { return planAnahtar(x.dv.ders, x.dv.sinif); })) {
      var ig = Y.siniflar(Pr).map(function (x) { return (String(x).match(/\d+/) || [''])[0]; }).filter(function (g, i, a) { return g && a.indexOf(g) === i; });
      ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce'].forEach(function (d) { ig.forEach(function (g) {
        liste.push({ ders: d, g: g, dv: { ders: d, sinif: g + '. sınıf', kaynak: 'MEB çerçeve planı' } }); }); });
    }
    liste = liste.filter(function (x) { return x.ders && (planAnahtar(x.dv.ders, x.dv.sinif) || (x.kayit && x.dv.kaynak === 'Kendi temalarım')); });
    var bekle = liste.map(function (x) { return planAnahtar(x.dv.ders, x.dv.sinif); }).filter(function (k, i, a) { return k && !window.MEB_PLAN[k] && a.indexOf(k) === i; });
    if (bekle.length) { var n = bekle.length; bekle.forEach(function (k) { planYukle(k, function () { if (--n === 0) E.defter(p); }); }); return; }
    if (Y.kademeTur(Pr) === 'okuloncesi' && !liste.length) {
      $('#icerik').innerHTML = '<p class="bos">Okul öncesinde ders defteri yerine günlük eğitim akışı yazılır. Onu Okul Öncesi Planları içindeki Günlük Plan’dan hazırlayabilirsin.</p><a class="dugme birincil genis" href="#/form/oo-gunluk-plan/yeni">Günlük planı aç</a>';
      return;
    }
    if (!liste.length && p[1] !== 'b') {
      $('#icerik').innerHTML = '<p class="bos">Profilindeki derslerin yıllık planı uygulamada yok, bu yüzden hazır metin gelmiyor. Başka bir dersin planından metin almak için aşağıdaki düğmeye bas.</p><a class="dugme birincil genis" href="#/defter/b">Başka ders seç</a>';
      return;
    }
    // "Başka ders seç": #/defter/b/<ders>/<sınıf>/<hafta>
    var baska = p[1] === 'b';
    if (baska) {
      var bGr = mebDersleri().filter(function (gr) { return !/^Diğer kademeler/.test(gr.g); }), bTum = [].concat.apply([], bGr.map(function (gr) { return gr.l; })).filter(function (d) { return Object.keys((window.MEB_PLAN_LISTE || {})[d] || {}).length; });
      var bd = decodeURIComponent(p[2] || '') || (liste[0] || {}).ders || '';
      if (bTum.indexOf(bd) < 0) bd = bTum[0] || bd;
      var bgl = (App.dersSiniflari(bd) || []).map(String), kAr = { ilkokul: [1, 4], ortaokul: [5, 8], lise: [9, 12] }[Y.kademeTur(App.profil() || {})];
      if (kAr) { var bgk = bgl.filter(function (g) { return +g >= kAr[0] && +g <= kAr[1]; }); if (bgk.length) bgl = bgk; }
      var pgl = Y.siniflar(App.profil() || {}).map(function (x) { return (String(x).match(/\d+/) || [''])[0]; }).filter(function (g) { return bgl.indexOf(g) >= 0; });
      var bg = p[3] && bgl.indexOf(p[3]) >= 0 ? p[3] : (pgl[0] || bgl[0] || '');
      var kay = App.belgeler().filter(function (b) { return b.sablon === 'yillik-plan' && App.dersEslestir(b.degerler.ders || '') === App.dersEslestir(bd) && (String(b.degerler.sinif || '').match(/\d+/) || [''])[0] === bg; })[0];
      var bdv = kay ? kay.degerler : { ders: bd, sinif: bg ? bg + '. sınıf' : '', kaynak: 'MEB çerçeve planı' };
      var bAn = planAnahtar(bdv.ders, bdv.sinif);
      if (bAn && !window.MEB_PLAN[bAn]) { planYukle(bAn, function () { E.defter(p); }); return; }
      liste.push({ ders: bd, g: bg, kayit: kay, dv: bdv, baska: true, gl: bgl });
      p = [p[0], String(liste.length - 1), p[4]];
    }
    var sec = 0;
    if (p[1] != null) {
      var bi = liste.findIndex(function (x) { return x.kayit && x.kayit.id === p[1]; });
      sec = bi >= 0 ? bi : Math.max(0, Math.min(liste.length - 1, parseInt(p[1], 10) || 0));
    }
    var it = liste[sec];
    var hedef = function (h) { return it.baska ? '#/defter/b/' + encodeURIComponent(it.ders) + '/' + it.g + (h != null ? '/' + h : '') : '#/defter/' + sec + (h != null ? '/' + h : ''); };
    var satir = planSatirlari(it.dv).filter(function (r) { return !r.tatil; });
    var bug = Y.bugun(), idx = 0;
    satir.forEach(function (r, i) { if (r.h.bas <= bug) idx = i; });
    if (p[2] != null) idx = Math.max(0, Math.min(satir.length - 1, parseInt(p[2], 10) || 0));
    var r = satir[idx];
    var bos = !planAnahtar(it.dv.ders, it.dv.sinif) && !(it.kayit && it.dv.kaynak === 'Kendi temalarım');
    var metin = r ? [r.tema, r.konu, ciktiKisa(r.icerik)].filter(Boolean).join('\n').split('\n').map(function (l) { return l.trim(); })
      .filter(function (l, i, a) { return l && !/^[\/|\-–]+$/.test(l) && a.indexOf(l) === i; }).join('\n') || '(Bu hafta için planda içerik yok)' : '';
    $('#icerik').innerHTML = '<div class="alan"><label>Ders ve sınıf</label><select id="planSec">' + liste.filter(function (x) { return !x.baska; }).map(function (x, i) {
        return '<option value="' + i + '"' + (i === sec ? ' selected' : '') + '>' + App.esc((x.g ? x.g + '. sınıf · ' : '') + x.ders) + '</option>';
      }).join('') + '<option value="b"' + (it.baska ? ' selected' : '') + '>Başka ders seç…</option></select></div>' + (it.baska ? '' : App.profilNotu()) +
      (it.baska ? '<div class="alan"><label>Ders</label><select id="bDers">' + bGr.map(function (gr) { return { g: gr.g, l: gr.l.filter(function (d) { return bTum.indexOf(d) >= 0; }) }; }).filter(function (gr) { return gr.l.length; }).map(function (gr) { return '<optgroup label="' + App.esc(gr.g) + '">' + gr.l.map(function (d) { return '<option' + (d === it.ders ? ' selected' : '') + '>' + App.esc(d) + '</option>'; }).join('') + '</optgroup>'; }).join('') +
        '</select></div><div class="alan"><label>Sınıf düzeyi</label><select id="bSinif">' + it.gl.map(function (g) { return '<option value="' + g + '"' + (g === it.g ? ' selected' : '') + '>' + g + '. sınıf</option>'; }).join('') + '</select></div>' : '') +
      (bos ? '<p class="ipucu">Bu ders ve sınıfın yıllık planı uygulamada yok. Yıllık planda “Kendi temalarım” bölümünü doldurursan metin buraya gelir.</p>' : '') +
      '<div class="gezgin"><button class="kucuk" id="onceki">&#8592; Önceki</button><b>' + (r ? r.h.no + '. hafta · ' + Y.tarih(r.h.bas) + ' - ' + Y.tarih(r.h.bit) : '') + '</b><button class="kucuk" id="sonraki">Sonraki &#8594;</button></div>' +
      '<div class="defter" id="defterMetin">' + App.esc(metin) + '</div>' +
      (r && r.h.not ? '<p class="ipucu">Bu hafta: ' + App.esc(r.h.not) + '</p>' : '') +
      '<button class="birincil genis" id="kopyala">Metni kopyala</button><p class="ipucu">Kopyaladıktan sonra e-Okul’da ders defterindeki kazanım/konu alanına yapıştır.</p>';
    $('#planSec').onchange = function () { App.git(this.value === 'b' ? '#/defter/b/' + encodeURIComponent(it.ders) + '/' + it.g : '#/defter/' + this.value); };
    if (it.baska) {
      $('#bDers').onchange = function () { App.git('#/defter/b/' + encodeURIComponent(this.value)); };
      $('#bSinif').onchange = function () { App.git('#/defter/b/' + encodeURIComponent(it.ders) + '/' + this.value); };
    }
    $('#onceki').onclick = function () { App.git(hedef(idx - 1)); };
    $('#sonraki').onclick = function () { App.git(hedef(idx + 1)); };
    $('#kopyala').onclick = function () { kopyala(metin); };
  };
  App.kopyala = function (t) { kopyala(t); };
  function kopyala(t) {
    var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (!ok && navigator.clipboard) { navigator.clipboard.writeText(t).then(function () { App.bildir('Kopyalandı'); }); return; }
    App.bildir(ok ? 'Kopyalandı' : 'Kopyalanamadı, metni basılı tutarak seç');
  }

  // ---------------- Sınıflar ----------------
  // Bozuk kayıt (elle değiştirilmiş yedek vb.) ekranı kilitlemesin: türü yanlış olan kayıt yok sayılır
  function okuG(k, d) { return App.okuT(k, d); }
  function siniflar() {
    return okuG('oe_siniflar', []).filter(function (s) { return s && typeof s === 'object' && typeof s.id === 'string'; }).map(function (s) {
      if (!Array.isArray(s.ogrenciler)) s.ogrenciler = [];
      s.ogrenciler = s.ogrenciler.filter(function (o) { return o && typeof o === 'object'; });
      if (typeof s.ad !== 'string') s.ad = String(s.ad || 'Sınıf'); return s;
    });
  }
  function sinifKaydet(l) { App.yaz('oe_siniflar', l); }
  // Sınıflarım ile profildeki sınıflar tek liste: eklenen, adı değişen ya da silinen sınıf profilde de değişir
  function profilSinif(eski, yeni) {
    var p = App.profil(); if (!p) return;
    var l = Y.siniflar(p), i = -1;
    l.forEach(function (x, j) { if (i < 0 && eski && Y.sinifNorm(x) === Y.sinifNorm(eski)) i = j; });
    if (yeni && l.some(function (x, j) { return j !== i && Y.sinifNorm(x) === Y.sinifNorm(yeni); })) yeni = null;
    if (i >= 0) { if (yeni) l[i] = yeni; else l.splice(i, 1); } else if (yeni) l.push(yeni); else return;
    p.siniflar = l.join(', '); App.yaz('oe_profil', p);
  }
  // Öğrenci kayıtları (puan, sınav, görev, gelişim) "numara ya da ad" ile tutulur. Liste değişince kayıtlar yeni anahtara taşınır.
  // Eşleştirme: önce aynı ad, sonra aynı numara (ad düzeltilmiş). Hiçbir kayıt silinmez: listeden çıkan öğrencinin kaydı
  // anahtarında kalır (öğrenci geri yazılınca puanları da gelir); başka öğrencinin kaydının üstüne yazılacaksa oe_ogr_arsiv'e konur.
  function ogrAnahtar(o) { return o.no || o.ad; }
  function ogrTasi(sid, eski, yeni) {
    var nrm = function (x) { return String(x || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); };
    var harita = {}, kullanildi = [], eslesmedi = [];
    eski.forEach(function (o) {
      var j = -1; yeni.some(function (n, i) { if (kullanildi.indexOf(i) < 0 && nrm(n.ad) === nrm(o.ad)) { j = i; return true; } });
      if (j >= 0) { kullanildi.push(j); harita[ogrAnahtar(o)] = ogrAnahtar(yeni[j]); } else eslesmedi.push(o);
    });
    eslesmedi.forEach(function (o) {
      if (!o.no) return;
      var j = -1; yeni.some(function (n, i) { if (kullanildi.indexOf(i) < 0 && String(n.no) === String(o.no)) { j = i; return true; } });
      if (j >= 0) { kullanildi.push(j); harita[ogrAnahtar(o)] = ogrAnahtar(yeni[j]); }
    });
    if (!Object.keys(harita).some(function (k) { return harita[k] !== k; })) return;
    var arsiv = okuG('oe_ogr_arsiv', {}), zaman = new Date().toISOString();
    var tasi = function (obj, yer) {
      if (!obj || typeof obj !== 'object') return obj;
      var out = {}, hedef = {};
      Object.keys(harita).forEach(function (k) { if (k in obj) hedef[harita[k]] = obj[k]; });
      Object.keys(obj).forEach(function (k) {
        if (k in harita) return; // eşleşen öğrencinin kaydı yeni anahtarına gider
        if (k in hedef) { (arsiv[sid] = arsiv[sid] || []).push({ yer: yer, anahtar: k, veri: obj[k], zaman: zaman }); return; } // üstüne yazılacak eski kayıt saklanır
        out[k] = obj[k];
      });
      Object.keys(hedef).forEach(function (k) { out[k] = hedef[k]; });
      return out;
    };
    var cz = okuG('oe_cizelge', {}); Object.keys(cz).forEach(function (k) { if (k.split(':').pop() === sid && cz[k]) cz[k].veri = tasi(cz[k].veri, 'cizelge:' + k); }); App.yaz('oe_cizelge', cz);
    var gl = okuG('oe_gelisim', {}); Object.keys(gl).forEach(function (k) { if (k.indexOf(sid + '|') === 0 && gl[k]) { gl[k].d = tasi(gl[k].d, 'gelisim:' + k); gl[k].n = tasi(gl[k].n, 'gelisim-not:' + k); } }); App.yaz('oe_gelisim', gl);
    var gr = okuG('oe_gorev', {}); (Array.isArray(gr[sid]) ? gr[sid] : []).forEach(function (g) { if (g) g.o = tasi(g.o, 'gorev:' + g.id); }); App.yaz('oe_gorev', gr);
    var sn = okuG('oe_sinav', {}); Object.keys(sn).forEach(function (k) { if ((k === sid || k.indexOf(sid + ':') === 0) && sn[k]) sn[k].veri = tasi(sn[k].veri, 'sinav:' + k); }); App.yaz('oe_sinav', sn);
    if (arsiv[sid] && arsiv[sid].length) App.yaz('oe_ogr_arsiv', arsiv);
  }
  App.ogrTasi = ogrTasi;
  function ogrParse(metin) {
    return Y.satirlar(metin).map(function (l) {
      var m = /^(\d+)[\s.\-)]+(.+)$/.exec(l);
      return m ? { no: m[1], ad: m[2].trim() } : { no: '', ad: l };
    });
  }
  // ---- Fotoğraftan sınıf listesi ----
  // Telefonun okuduğu yazı satırları (metin + konum) aynı yükseklikteki satırlar birleştirilerek tablo satırlarına dizilir
  function fotoSatirlari(l) {
    var rows = [];
    (l || []).slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (x) {
      var r = rows.filter(function (r) { return Math.abs(r.y - x.y) < Math.max(r.h, x.h) * 0.6; })[0];
      if (r) { r.l.push(x); r.y = (r.y * (r.l.length - 1) + x.y) / r.l.length; } else rows.push({ y: x.y, h: x.h || 20, l: [x] });
    });
    return rows.map(function (r) { return r.l.sort(function (a, b) { return a.x - b.x; }).map(function (x) { return x.t; }).join(' '); });
  }
  // e-Okul listesi (S.No, Okul No, Adı Soyadı, Cinsiyet) ya da elle yazılmış "No Ad Soyad" satırlarından öğrenci çıkarılır
  var FOTO_ATLA = ['erkek', 'kız', 'kiz', 'kadın', 'e', 'k', 'öğrenci', 'ogrenci'];
  function fotoOgrenciler(satirlar) {
    var out = [];
    satirlar.forEach(function (t) {
      t = String(t || '').replace(/[|_]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!t || /ad[ıi]\s*soyad|okul\s*no|s\.?\s*no\b|sıra\s*no|cinsiyet|sınıf\s*listesi|şube|öğretmen|müdür|sayfa|e-?okul|sayısı|toplam|\bmevcut\b/.test(t.toLocaleLowerCase('tr-TR'))) return;
      var nums = [], ad = [], adBasladi = false;
      t.split(' ').forEach(function (w) {
        var sade = w.replace(/^[.,;:()\-]+|[.,;:()\-]+$/g, '');
        if (/^\d+$/.test(sade)) { if (!adBasladi) nums.push(sade); return; }
        if (/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû'’-]+$/.test(sade) && FOTO_ATLA.indexOf(sade.toLocaleLowerCase('tr-TR')) < 0) { ad.push(sade); adBasladi = true; }
      });
      if (ad.length < 2) return;
      var isim = ad.join(' ');
      if (isim === isim.toLocaleUpperCase('tr-TR')) isim = isim.toLocaleLowerCase('tr-TR').replace(/(^|\s)([a-zçğıöşüâîû])/g, function (m, a, b) { return a + b.toLocaleUpperCase('tr-TR'); });
      out.push({ no: nums.length ? nums[nums.length - 1] : '', ad: isim });
    });
    return out;
  }
  App.fotoListe = function (l) { return fotoOgrenciler(fotoSatirlari(l)); };

  // Profilde yazılı şubeler Sınıflarım'a kendiliğinden eklenir (öğretmen ikinci kez yazmasın)
  function profilSiniflariniEkle() {
    var l = siniflar(), var_ = l.map(function (s) { return Y.sinifNorm(s.ad); }), ek = 0;
    Y.siniflar(App.profil()).forEach(function (ad, i) { if (var_.indexOf(Y.sinifNorm(ad)) < 0) { l.push({ id: 's' + Date.now().toString(36) + i, ad: ad, ogrenciler: [] }); var_.push(Y.sinifNorm(ad)); ek++; } });
    if (ek) sinifKaydet(l);
    return l;
  }
  App.profilSiniflariniEkle = profilSiniflariniEkle;
  E.siniflar = function () {
    App.ust('Sınıflar', true);
    var l = profilSiniflariniEkle();
    $('#icerik').innerHTML = '<p class="acik">Sınıflarını ve öğrenci listelerini bir kez ekle; öğrenci kontrol, sözlü takip, sınav analizi ve rastgele seçici bu listeleri kullanır.</p>' +
      (l.length ? '<div class="liste">' + l.map(function (s) {
        return '<a class="satir" href="#/sinif/' + s.id + '">' + App.ikon('Sınıf İşlemleri') + '<span class="ad">' + App.esc(s.ad) + '<small>' + (s.ogrenciler.length ? s.ogrenciler.length + ' öğrenci' : 'Öğrenci listesi ekle') + '</small></span>' + App.CHEV + '</a>';
      }).join('') + '</div>' : '<p class="bos">Henüz sınıf yok.</p>') +
      '<div class="kart"><b>Yeni sınıf</b><input id="yeniSinif" placeholder="ör. 7/A"><button class="birincil genis" id="sinifEkle" style="margin-top:8px">Ekle</button></div>';
    $('#sinifEkle').onclick = function () {
      var ad = $('#yeniSinif').value.trim(); if (!ad) { App.bildir('Önce sınıfın adını yaz (ör. 7/A)'); $('#yeniSinif').focus(); return; }
      var l2 = siniflar(), id = 's' + Date.now().toString(36), aynisi = l2.filter(function (x) { return Y.sinifNorm(x.ad) === Y.sinifNorm(ad); })[0];
      if (aynisi) return App.git('#/sinif/' + aynisi.id);
      l2.push({ id: id, ad: ad, ogrenciler: [] }); sinifKaydet(l2); profilSinif(null, ad); App.git('#/sinif/' + id);
    };
  };
  E.sinif = function (p) {
    var l = siniflar(), s = l.filter(function (x) { return x.id === p[1]; })[0];
    if (!s) return App.git('#/siniflar');
    App.ust(s.ad, true);
    $('#icerik').innerHTML = '<div class="alan"><label>Sınıf adı</label><input id="sAd" value="' + App.esc(s.ad) + '"></div>' +
      '<div class="alan"><label>Öğrenciler (her satıra "No Ad Soyad", ör. "125 Ali Yılmaz"). e-Okul listesinden kopyalayıp yapıştırabilirsin.</label><textarea id="sOgr" rows="12">' +
      App.esc(s.ogrenciler.map(function (o) { return (o.no ? o.no + ' ' : '') + o.ad; }).join('\n')) + '</textarea></div>' +
      (window.Android && window.Android.fotoOku ? '<button class="ikincil genis" id="sFoto" style="margin-bottom:8px">Fotoğraftan ya da PDF’den al (e-Okul listesi ya da kâğıt liste)</button>' : '') +
      '<div class="yanyana"><button class="birincil" id="sKaydet">Kaydet</button><button class="ikincil tehlike" id="sSil">Sınıfı sil</button></div>' +
      '<button class="ikincil genis" id="sListe">Sınıf listesini PDF/Word yap</button>';
    var ta = $('#sOgr'); ta.style.minHeight = '240px';
    if ($('#sFoto')) $('#sFoto').onclick = function () {
      window.onFotoHata = function (m) { App.bildir(m); };
      window.onFotoOkundu = function (json) {
        var l = []; try { l = App.fotoListe(JSON.parse(json)); } catch (e) { }
        if (!l.length) return App.bildir('Fotoğrafta ya da PDF’te öğrenci satırı bulunamadı. Fotoğraf çekiyorsan listeyi düz ve yakından çek.');
        var eski = ta.value.trim(), yeni = l.map(function (o) { return (o.no ? o.no + ' ' : '') + o.ad; }).join('\n');
        ta.value = eski ? eski + '\n' + yeni : yeni; if (App.otoBoyut) App.otoBoyut(ta.parentNode); ta.focus();
        App.bildir(l.length + ' öğrenci okundu. Kontrol edip Kaydet’e bas.');
      };
      window.Android.fotoOku();
    };
    $('#sKaydet').onclick = function () {
      var yeniL = ogrParse($('#sOgr').value), gor = {}, cift = null;
      yeniL.forEach(function (o) { var k = ogrAnahtar(o); if (gor[k] && !cift) cift = o.no ? o.no + ' numarası' : '“' + o.ad + '” adı'; gor[k] = 1; });
      if (cift) return App.bildir(cift + ' iki öğrencide var. Puanları karışmasın diye düzeltip yeniden kaydet.');
      var eskiAd = s.ad, eskiL = s.ogrenciler.slice(); s.ad = $('#sAd').value.trim() || s.ad; s.ogrenciler = yeniL;
      if (!App.yaz('oe_siniflar', l)) { s.ad = eskiAd; s.ogrenciler = eskiL; return; }
      ogrTasi(s.id, eskiL, yeniL); taslakSil();
      if (s.ad !== eskiAd) profilSinif(eskiAd, s.ad); App.bildir(s.ogrenciler.length + ' öğrenci kaydedildi'); App.git('#/siniflar');
    };
    // 3: Kaydet'e basmadan çıkılırsa yazılanlar taslak olarak kalır, geri gelince sorulmadan yerine konur
    // Taslaklar sınıf başına tutulur: { sınıfKimliği: { ad, ogr } } (eski tek taslak { id, ad, ogr } de okunur)
    var taslaklar = function () { var t = okuG('oe_sinif_taslak', {}); if (t && typeof t.id === 'string') { var y = {}; y[t.id] = { ad: t.ad, ogr: t.ogr }; t = y; } return t; };
    var taslakSil = function () { var t = taslaklar(); delete t[s.id]; try { if (Object.keys(t).length) App.yaz('oe_sinif_taslak', t); else localStorage.removeItem('oe_sinif_taslak'); } catch (e) { } };
    var tsk = taslaklar()[s.id];
    if (tsk && typeof tsk.ogr === 'string' && (tsk.ogr !== ta.value || tsk.ad !== $('#sAd').value)) {
      ta.value = tsk.ogr; $('#sAd').value = tsk.ad;
      ta.insertAdjacentHTML('afterend', '<small class="not">Kaydetmeden çıktığın liste geri getirildi. Kaydet’e basmayı unutma.</small>');
    }
    var taslakYaz = function () { var t = taslaklar(); t[s.id] = { ad: $('#sAd').value, ogr: ta.value }; App.yaz('oe_sinif_taslak', t); };
    ta.addEventListener('input', taslakYaz); $('#sAd').addEventListener('input', taslakYaz);
    $('#sSil').onclick = function () {
      if (this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Emin misin? Evraklardan da kalkar'; return; }
      sinifKaydet(l.filter(function (x) { return x.id !== s.id; })); profilSinif(s.ad, null); App.git('#/siniflar');
    };
    $('#sListe').onclick = function () {
      var rows = [['S.No', 'Okul No', 'Adı Soyadı', '', '', '']];
      s.ogrenciler.forEach(function (o, i) { rows.push([String(i + 1), o.no, o.ad, '', '', '']); });
      App.onizle(s.ad + ' sınıf listesi', [{ t: 'baslik', m: Y.ustBaslik(App.profil(), s.ad + ' sınıf listesi') }, { t: 'tablo', bas: true, g: [8, 12, 40, 13, 13, 14], s: rows }]);
    };
  };
  // Varsayılan sınıf: öğrenci listesi girilmiş ilk sınıf
  function ilkDolu(l) { var d = l.filter(function (x) { return x.ogrenciler.length; })[0] || l[0]; return d && d.id; }
  function sinifSecici(secili) {
    var l = siniflar();
    if (!l.length) return '<p class="bos">Önce <a href="#/siniflar">Sınıflar</a> bölümünden bir sınıf ve öğrenci listesi ekle.</p>';
    return '<div class="alan"><label>Sınıf</label><select id="sinifSec">' + l.map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === secili ? ' selected' : '') + '>' + App.esc(s.ad) + ' (' + s.ogrenciler.length + ')</option>'; }).join('') + '</select></div>' + App.profilNotu('sinif') +
      // Öğrencisi olmayan sınıfta doğrudan listeye gidilir
      (function () { var x = l.filter(function (y) { return y.id === secili; })[0]; return x && !x.ogrenciler.length ? '<p class="bos">Bu sınıfta öğrenci yok. <a href="#/sinif/' + x.id + '">Öğrenci listesini ekle</a></p>' : ''; })();
  }

  // ---------------- Çizelgeler (kontrol, puan, dil, performans) ----------------
  var TURLER = {
    kontrol: { ad: 'Öğrenci Kontrol', tip: 'isaret', kolonlar: ['Ödev', 'Defter', 'Kitap'], acik: 'Her sütun bir kontrol (ödev, defter, materyal…). Hücreye dokununca ✓ / ✗ / – arasında değişir.' },
    puan: { ad: 'Deneme & Quiz & Sözlü Takip', tip: 'puan', kolonlar: ['Sözlü 1', 'Quiz 1', 'Deneme 1'], acik: 'Sütun ekleyip her öğrencinin puanını gir; ortalama otomatik hesaplanır.' },
    dil: { ad: 'Yazılı Konuşma Dinleme Ortalaması', tip: 'puan', kolonlar: ['Yazılı', 'Konuşma', 'Dinleme'], acik: 'Yabancı dil dersleri için yazılı, konuşma ve dinleme puanlarının ortalaması.' },
    performans: { ad: 'Performans Proje', tip: 'puan', kolonlar: ['Performans 1', 'Performans 2', 'Proje'], acik: 'Performans görevi ve proje ödevi puanları. Ölçütleri Süreç Değerlendirme Ölçekleri’nden hazırlayabilirsin.' }
  };
  function cizelgeler() { return okuG('oe_cizelge', {}); }
  E.cizelge = function (p) {
    var tur = TURLER[p[1]]; if (!tur) return App.git('#/');
    App.ust(tur.ad, true);
    var l = siniflar(), sid = p[2] || ilkDolu(l), s = l.filter(function (x) { return x.id === sid; })[0];
    var html = '<p class="acik">' + App.esc(tur.acik) + '</p>' + sinifSecici(sid);
    if (!s) { $('#icerik').innerHTML = html; bagSinif(p[1]); return; }
    var hepsi = cizelgeler(), key = p[1] + ':' + s.id;
    var c = hepsi[key] || { kolonlar: tur.kolonlar.slice(), veri: {} };
    html += '<div class="yatay"><table class="izgara"><tr><th>Öğrenci</th>' + c.kolonlar.map(function (k, i) {
      return '<th><input data-kol="' + i + '" value="' + App.esc(k) + '" style="width:54px;font-weight:700;font-size:12.5px;padding:8px 2px;background:transparent"></th>'; }).join('') +
      (tur.tip === 'puan' ? '<th>Ort.</th>' : '<th>✓</th>') + '</tr>';
    s.ogrenciler.forEach(function (o, ri) {
      var key2 = o.no || o.ad, satir = c.veri[key2] || [];
      html += '<tr><td class="ad">' + App.esc((o.no ? o.no + ' ' : '') + o.ad) + '</td>' + c.kolonlar.map(function (k, ci) {
        var d = satir[ci] == null ? '' : satir[ci];
        return tur.tip === 'puan'
          ? '<td><input type="number" inputmode="decimal" data-r="' + ri + '" data-c="' + ci + '" value="' + App.esc(d) + '"></td>'
          : '<td><button class="isaret" data-r="' + ri + '" data-c="' + ci + '" style="border:0;background:none;width:50px;padding:8px 0;font-size:18px">' + (d || '–') + '</button></td>';
      }).join('') + '<td class="oz" data-oz="' + ri + '"></td></tr>';
    });
    html += '</table></div><div class="yanyana"><button class="ikincil" id="kolEkle">+ Sütun</button><button class="ikincil" id="kolSil">− Son sütun</button></div>' +
      '<button class="birincil genis" id="cRapor">PDF / Word çıktısı</button>';
    $('#icerik').innerHTML = html;
    bagSinif(p[1]);
    function kaydet() { hepsi[key] = c; App.yaz('oe_cizelge', hepsi); ozet(); }
    function ozet() {
      s.ogrenciler.forEach(function (o, ri) {
        var satir = c.veri[o.no || o.ad] || [], hucre = $('[data-oz="' + ri + '"]');
        if (tur.tip === 'puan') {
          var say = satir.slice(0, c.kolonlar.length).filter(function (x) { return x !== '' && x != null && !isNaN(parseFloat(x)); });
          hucre.textContent = say.length ? (say.reduce(function (a, b) { return a + parseFloat(b); }, 0) / say.length).toFixed(1) : '';
        } else {
          hucre.textContent = satir.slice(0, c.kolonlar.length).filter(function (x) { return x === '✓'; }).length + '/' + c.kolonlar.length;
        }
      });
    }
    ozet();
    $$('[data-kol]').forEach(function (el) { el.oninput = function () { c.kolonlar[+el.getAttribute('data-kol')] = el.value; kaydet(); }; });
    $$('input[data-r]').forEach(function (el) {
      el.oninput = function () {
        var o = s.ogrenciler[+el.getAttribute('data-r')], k = o.no || o.ad;
        (c.veri[k] = c.veri[k] || [])[+el.getAttribute('data-c')] = el.value; kaydet();
      };
    });
    $$('button.isaret').forEach(function (el) {
      el.onclick = function () {
        var o = s.ogrenciler[+el.getAttribute('data-r')], k = o.no || o.ad, ci = +el.getAttribute('data-c');
        var cur = (c.veri[k] || [])[ci] || '', nxt = cur === '' ? '✓' : cur === '✓' ? '✗' : '';
        (c.veri[k] = c.veri[k] || [])[ci] = nxt; el.textContent = nxt || '–'; kaydet();
      };
    });
    $('#kolEkle').onclick = function () { c.kolonlar.push((tur.tip === 'puan' ? 'Not ' : 'Kontrol ') + (c.kolonlar.length + 1)); kaydet(); E.cizelge(p.slice(0, 2).concat([s.id])); };
    $('#kolSil').onclick = function () {
      if (c.kolonlar.length <= 1) return;
      var ci = c.kolonlar.length - 1, dolu = Object.keys(c.veri).some(function (k) { var v = (c.veri[k] || [])[ci]; return v !== '' && v != null; });
      if (dolu && this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Puanlar da silinsin mi? Yeniden dokun'; return; }
      c.kolonlar.pop(); Object.keys(c.veri).forEach(function (k) { if (c.veri[k]) c.veri[k].length = Math.min(c.veri[k].length, ci); }); kaydet(); E.cizelge(p.slice(0, 2).concat([s.id]));
    };
    $('#cRapor').onclick = function () {
      var rows = [['No', 'Adı Soyadı'].concat(c.kolonlar).concat([tur.tip === 'puan' ? 'Ortalama' : 'Toplam'])];
      s.ogrenciler.forEach(function (o, ri) {
        var satir = c.veri[o.no || o.ad] || [];
        rows.push([o.no, o.ad].concat(c.kolonlar.map(function (k, ci) { return satir[ci] || ''; })).concat([$('[data-oz="' + ri + '"]').textContent]));
      });
      App.onizle(tur.ad + ' ' + s.ad, [{ t: 'baslik', m: Y.ustBaslik(App.profil(), s.ad + ' ' + tur.ad) }, { t: 'tablo', bas: true, s: rows, sz: 18 },
        { t: 'imza', k: [{ ad: App.profil().ogretmen || '', unvan: (App.profil().brans || '') + ' Öğretmeni' }], kolon: 1 }]);
    };
  };
  function bagSinif(tur, rota) {
    var el = $('#sinifSec'); if (el) el.onchange = function () { App.git((rota || '#/cizelge/' + tur) + '/' + this.value); };
  }

  // ---------------- Gelişim raporu yardımcısı ----------------
  // MEB genelgesi: 1-3, 5-7 ve 9-11. sınıflarda her ünite/tema sonunda öğrenci gelişim raporu e-Okul'a girilir.
  // Öğretmen öğrencileri dört düzeyden birine işaretler; e-Okul'a girerken bakacağı liste ve kısa görüş cümlesi hazırlanır.
  var GELISIM_DUZEY = [
    { k: 'Henüz', ad: 'Henüz gerçekleştiremedi', g: 'ünitesindeki öğrenme çıktılarını henüz gerçekleştiremedi. Ek çalışma ve destekle tekrar etmesi önerilir.' },
    { k: 'Kısmen', ad: 'Kısmen gerçekleştirdi', g: 'ünitesindeki öğrenme çıktılarını kısmen gerçekleştirdi. Çalışırken sıklıkla desteğe ihtiyaç duydu.' },
    { k: 'Büyük oranda', ad: 'Büyük oranda gerçekleştirdi', g: 'ünitesindeki öğrenme çıktılarını büyük oranda gerçekleştirdi. Bazı noktalarda küçük hatalar yaptı.' },
    { k: 'Bağımsız', ad: 'Bağımsız ve başarılı', g: 'ünitesindeki öğrenme çıktılarını bağımsız ve başarılı biçimde gerçekleştirdi.' }
  ];
  var GR = { ders: '', u: null };
  function temaAdi(t) {
    var s = Y.satirlar(t)[0] || '';
    if (s && s === s.toLocaleUpperCase('tr-TR')) s = s.toLocaleLowerCase('tr-TR').replace(/(^|[\s:(“"-]|\.\s)([a-zçğıöşü])/g, function (m, a, b) { return a + b.toLocaleUpperCase('tr-TR'); }).replace(/\b(Ve|İle|İçin)\b/g, function (w) { return w.toLocaleLowerCase('tr-TR'); });
    return s.replace(/\s+/g, ' ').trim();
  }
  // Plandaki ardışık aynı temalar bir ünite sayılır
  function uniteler(ders, g) {
    var out = [];
    planSatirlari({ ders: ders, sinif: String(g) }).forEach(function (r) {
      if (r.tatil || !r.tema || /OKUL TEMELL/i.test(r.tema)) return;
      var ad = temaAdi(r.tema), son = out[out.length - 1];
      if (!ad) return;
      if (son && son.ad === ad) { son.bit = r.h.bit; son.son = r.h.no; son.cikti.push(r.icerik); return; }
      out.push({ ad: ad, bas: r.h.bas, bit: r.h.bit, ilk: r.h.no, son: r.h.no, cikti: [r.icerik] });
    });
    out.forEach(function (u) {
      var gor = {}, l = [];
      u.cikti.forEach(function (t) { ciktiKisa(toparla(t, true)).split('\n').forEach(function (x) { x = x.trim(); if (x && !gor[x]) { gor[x] = 1; l.push(x); } }); });
      // Aynı haftada sonraki ünitenin çıktısı da yazılmış olabilir: kodu ünitenin çoğunluk koduna (BTY.6.4) uymayanlar atılır
      var anah = function (x) { var m = x.match(/^([A-ZÇĞİÖŞÜa-zçğıöşü]{1,6}\.\d+\.\d+)\./); return m ? m[1].toLocaleUpperCase('tr-TR') : ''; }, say = {}, en = '';
      l.forEach(function (x) { var k = anah(x); if (k) { say[k] = (say[k] || 0) + 1; if (!en || say[k] > say[en]) en = k; } });
      u.cikti = en && say[en] >= 2 ? l.filter(function (x) { var k = anah(x); return !k || k === en; }) : l;
    });
    return out;
  }
  function sinifDuzeyi(ad) { var m = String(ad || '').match(/\d+/); return m && !/yaş|anasınıf/i.test(ad) ? +m[0] : 0; }
  E.gelisim = function (p) {
    App.ust('Gelişim Raporu Yardımcısı', true);
    var l = siniflar(), sid = p[1] || ilkDolu(l), s = l.filter(function (x) { return x.id === sid; })[0];
    var html = '<p class="acik">Ünite bitince öğrencileri dört düzeyden birine işaretle. e-Okul\'a girerken bakacağın liste ve kısa görüş cümleleri hazır olur.</p>' + sinifSecici(sid);
    var g = s ? sinifDuzeyi(s.ad) : 0;
    if (!s || !g) { $('#icerik').innerHTML = html + (s ? '<p class="bos">Bu sınıfın düzeyi anlaşılmadı. Sınıf adını "7/A" gibi yaz.</p>' : ''); bagSinif('', '#/gelisim'); return; }
    var benim = App.benimDerslerim().filter(function (d) { return planAnahtar(d, g); });
    var diger = Object.keys(window.MEB_PLAN_LISTE || {}).filter(function (d) { return benim.indexOf(d) < 0 && planAnahtar(d, g) && window.okulTuruUygun(d, App.profil()); }).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    if (!GR.ders || (benim.indexOf(GR.ders) < 0 && diger.indexOf(GR.ders) < 0)) { GR.ders = benim[0] || diger[0] || ''; GR.u = null; }
    var opt = function (d) { return '<option' + (d === GR.ders ? ' selected' : '') + '>' + App.esc(d) + '</option>'; };
    html += '<div class="alan"><label>Ders</label><select id="glDers">' + (benim.length ? '<optgroup label="Derslerim">' + benim.map(opt).join('') + '</optgroup>' : '') +
      (diger.length ? '<optgroup label="Diğer dersler">' + diger.map(opt).join('') + '</optgroup>' : '') + '</select></div>';
    if ([4, 8, 12].indexOf(g) >= 0) html += '<p class="acik">Not: Genelgeye göre gelişim raporu 1-3, 5-7 ve 9-11. sınıflarda zorunludur. Bu sınıf için istersen yine kullanabilirsin.</p>';
    $('#icerik').innerHTML = html + '<div id="glGovde"><p class="acik">Plan yükleniyor…</p></div>';
    bagSinif('', '#/gelisim');
    $('#glDers').onchange = function () { GR.ders = this.value; GR.u = null; E.gelisim(['gelisim', s.id]); };
    if (!GR.ders) { $('#glGovde').innerHTML = '<p class="bos">Bu sınıf düzeyi için MEB planı bulunamadı.</p>'; return; }
    planYukle(planAnahtar(GR.ders, g), function () {
      var u = uniteler(GR.ders, g), bugun = Y.bugun();
      if (!u.length) { $('#glGovde').innerHTML = '<p class="bos">Bu dersin planında ünite bilgisi yok.</p>'; return; }
      // Varsayılan: en son biten ünite
      if (GR.u == null || !u[GR.u]) { GR.u = 0; u.forEach(function (x, i) { if (x.bit <= bugun) GR.u = i; }); }
      var un = u[GR.u], hepsi = okuG('oe_gelisim', {}), key = s.id + '|' + GR.ders + '|' + un.ad, kayit = hepsi[key] || { d: {}, n: {} };
      var gv = '<div class="alan"><label>Ünite / tema</label><select id="glUnite">' + u.map(function (x, i) {
        return '<option value="' + i + '"' + (i === GR.u ? ' selected' : '') + '>' + App.esc(x.ad) + ' (' + x.ilk + (x.son !== x.ilk ? '-' + x.son : '') + '. hafta, bitiş ' + Y.tarih(x.bit) + ')</option>'; }).join('') + '</select></div>';
      if (!s.ogrenciler.length) { $('#glGovde').innerHTML = gv; bagUnite(); return; }
      gv += '<div class="kart"><b>Hepsine aynı düzeyi ver</b><div class="cipler" style="margin-top:8px">' + GELISIM_DUZEY.map(function (d, i) { return '<button type="button" class="cip" data-hepsi="' + (i + 1) + '">' + (i + 1) + ' ' + d.k + '</button>'; }).join('') + '</div>' +
        '<small class="acik">1 Henüz gerçekleştiremedi · 2 Kısmen · 3 Büyük oranda · 4 Bağımsız ve başarılı</small></div>';
      gv += '<div class="liste gl-liste">' + s.ogrenciler.map(function (o, ri) {
        var k = o.no || o.ad, d = kayit.d[k];
        return '<div class="satir gl-ogr" style="display:block"><b>' + App.esc((o.no ? o.no + ' ' : '') + o.ad) + '</b><div class="cipler" style="margin-top:6px">' +
          GELISIM_DUZEY.map(function (x, i) { return '<button type="button" class="cip' + (d === i + 1 ? ' secili' : '') + '" data-r="' + ri + '" data-d="' + (i + 1) + '">' + (i + 1) + ' ' + x.k + '</button>'; }).join('') +
          '</div><input data-not="' + ri + '" placeholder="Ek not (isteğe bağlı)" value="' + App.esc(kayit.n[k] || '') + '" style="margin-top:6px"></div>';
      }).join('') + '</div>';
      gv += '<p class="acik" id="glSay"></p><div class="yanyana"><button class="birincil" id="glRapor">PDF / Word</button><button class="ikincil" id="glKopya">Görüşleri kopyala</button></div>';
      $('#glGovde').innerHTML = gv;
      bagUnite();
      function gorus(o) {
        var k = o.no || o.ad, d = kayit.d[k]; if (!d) return '';
        return ('“' + un.ad + '” ' + GELISIM_DUZEY[d - 1].g + (kayit.n[k] ? ' ' + kayit.n[k].trim() : '')).trim();
      }
      function kaydet() { hepsi[key] = kayit; App.yaz('oe_gelisim', hepsi); say(); }
      function say() { var n = s.ogrenciler.filter(function (o) { return kayit.d[o.no || o.ad]; }).length; $('#glSay').textContent = n + ' / ' + s.ogrenciler.length + ' öğrenci işaretlendi'; }
      say();
      $$('[data-d]').forEach(function (b) {
        b.onclick = function () {
          var ri = +b.getAttribute('data-r'), o = s.ogrenciler[ri], k = o.no || o.ad, d = +b.getAttribute('data-d');
          kayit.d[k] = kayit.d[k] === d ? 0 : d;
          $$('[data-r="' + ri + '"]').forEach(function (x) { x.classList.toggle('secili', +x.getAttribute('data-d') === kayit.d[k]); });
          kaydet();
        };
      });
      $$('[data-hepsi]').forEach(function (b) {
        b.onclick = function () { var d = +b.getAttribute('data-hepsi'); s.ogrenciler.forEach(function (o) { kayit.d[o.no || o.ad] = d; }); kaydet(); E.gelisim(['gelisim', s.id]); };
      });
      $$('[data-not]').forEach(function (el) { el.oninput = function () { var o = s.ogrenciler[+el.getAttribute('data-not')]; kayit.n[o.no || o.ad] = el.value; kaydet(); }; });
      $('#glKopya').onclick = function () {
        App.kopyala(s.ogrenciler.map(function (o) { var t = gorus(o); return t ? (o.no ? o.no + ' ' : '') + o.ad + ': ' + t : ''; }).filter(Boolean).join('\n') || 'Henüz işaretlenen öğrenci yok.');
      };
      $('#glRapor').onclick = function () {
        var rows = [['No', 'Adı Soyadı', 'Düzey', 'Görüş']];
        s.ogrenciler.forEach(function (o) { var d = kayit.d[o.no || o.ad]; rows.push([o.no || '', o.ad, d ? d + ' - ' + GELISIM_DUZEY[d - 1].ad : '', gorus(o)]); });
        var pr = App.profil(), bl = [{ t: 'baslik', m: Y.ustBaslik(pr, s.ad + ' ' + GR.ders + ' Gelişim Raporu Listesi') },
          { t: 'p', m: 'Ünite / tema: ' + un.ad + ' (' + Y.tarih(un.bas) + ' - ' + Y.tarih(un.bit) + ')' }];
        if (un.cikti.length) bl.push({ t: 'p', m: 'Ünitenin öğrenme çıktıları:' }, { t: 'liste', numara: false, m: un.cikti });
        bl.push({ t: 'tablo', bas: true, g: [9, 24, 22, 45], s: rows, sz: 18 },
          { t: 'p', m: 'Düzeyler: 1 Henüz gerçekleştiremedi, 2 Kısmen gerçekleştirdi (sıklıkla destek aldı), 3 Büyük oranda gerçekleştirdi (bazen hata yaptı), 4 Bağımsız ve başarılı biçimde gerçekleştirdi.' },
          { t: 'imza', k: [{ ad: pr.ogretmen || '', unvan: GR.ders + ' Öğretmeni' }], kolon: 1 });
        App.onizle(s.ad + ' ' + GR.ders + ' gelişim raporu', bl);
      };
    });
    function bagUnite() { var el = $('#glUnite'); if (el) el.onchange = function () { GR.u = +this.value; E.gelisim(['gelisim', s.id]); }; }
  };

  // ---------------- Performans görevi ve proje takibi ----------------
  // Her görev: tür, ders, konu, veriliş ve teslim tarihi; öğrenci başına konu, teslim durumu ve puan
  function gorevler() { return okuG('oe_gorev', {}); }
  function gorevSatir(gv, o) { var k = o.no || o.ad; return gv.o[k] = gv.o[k] || {}; }
  E.gorev = function (p) {
    var l = siniflar(), sid = p[1] || ilkDolu(l), s = l.filter(function (x) { return x.id === sid; })[0];
    var hepsi = gorevler(), liste = s ? (hepsi[s.id] = Array.isArray(hepsi[s.id]) ? hepsi[s.id].filter(function (x) { return x && typeof x === 'object'; }) : []) : [];
    var gv = s && p[2] ? liste.filter(function (x) { return x.id === p[2]; })[0] : null;
    if (gv) return gorevDetay(s, gv, hepsi);
    App.ust('Performans ve Proje Takibi', true);
    var html = '<p class="acik">Performans görevi ve projeleri konu, veriliş ve teslim tarihiyle kaydet. Kimin teslim ettiğini ve puanını tek ekranda gör.</p>' + sinifSecici(sid);
    if (!s) { $('#icerik').innerHTML = html; bagSinif('', '#/gorev'); return; }
    var bugun = Y.bugun();
    html += liste.length ? '<div class="liste">' + liste.map(function (x) {
      var n = s.ogrenciler.filter(function (o) { return (x.o[o.no || o.ad] || {}).t === '✓'; }).length, gec = x.teslim && x.teslim < bugun && n < s.ogrenciler.length;
      return '<a class="satir" href="#/gorev/' + s.id + '/' + x.id + '">' + App.ikon('Sınıf İşlemleri') + '<span class="ad">' + App.esc(x.tur + (x.ders ? ' · ' + x.ders : '')) +
        '<small>' + App.esc((x.konu ? Y.satirlar(x.konu)[0] + ' · ' : '') + 'Teslim ' + (x.teslim ? Y.tarih(x.teslim) : 'belirsiz') + ' · ' + n + '/' + s.ogrenciler.length + ' teslim') + (gec ? ' · <b style="color:#E05A35">süresi geçti</b>' : '') + '</small></span>' + App.CHEV + '</a>';
    }).join('') + '</div>' : '<p class="bos">Bu sınıfa henüz görev verilmedi.</p>';
    html += '<div class="yanyana"><button class="birincil" data-yeni="Performans görevi">+ Performans görevi</button><button class="birincil" data-yeni="Proje">+ Proje</button></div>';
    if ((okuG('oe_cizelge', {})['performans:' + s.id] || {}).veri) html += '<a class="satir" href="#/cizelge/performans/' + s.id + '"><span class="ad">Önceki puan çizelgesi<small>Daha önce girdiğin performans ve proje puanları</small></span>' + App.CHEV + '</a>';
    $('#icerik').innerHTML = html;
    bagSinif('', '#/gorev');
    $$('[data-yeni]').forEach(function (b) {
      b.onclick = function () {
        if (b.disabled) return; b.disabled = true; // hızlı çift dokunuş iki görev açmasın
        var d = App.benimDerslerim()[0] || '', x = { id: 'g' + Date.now().toString(36), tur: b.getAttribute('data-yeni'), ders: d, konu: '', verilis: bugun, teslim: '', o: {} };
        liste.push(x); App.yaz('oe_gorev', hepsi); App.git('#/gorev/' + s.id + '/' + x.id);
      };
    });
  };
  function gorevDetay(s, gv, hepsi) {
    App.ust(gv.tur, true);
    var dersler = App.benimDerslerim(); if (gv.ders && dersler.indexOf(gv.ders) < 0) dersler.push(gv.ders);
    var bugun = Y.bugun(), gec = gv.teslim && gv.teslim < bugun;
    var html = '<div class="alan"><label>Ders</label><select id="gvDers"><option value="">Seçin…</option>' + dersler.map(function (d) { return '<option' + (d === gv.ders ? ' selected' : '') + '>' + App.esc(d) + '</option>'; }).join('') + '</select></div>' +
      '<div class="alan"><label>Konu</label><textarea id="gvKonu" rows="3" placeholder="Tek konu ya da her satıra bir konu">' + App.esc(gv.konu || '') + '</textarea><span class="not">Her satıra bir konu yazarsan "Konuları dağıt" öğrencilere sırayla verir.</span></div>' +
      '<div class="yanyana gv-tarih"><div class="alan" style="min-width:0;flex:1"><label>Veriliş tarihi</label><input type="date" id="gvVer" style="min-width:0;width:100%" value="' + App.esc(gv.verilis || '') + '"></div>' +
      '<div class="alan" style="min-width:0;flex:1"><label>Teslim tarihi</label><input type="date" id="gvTes" style="min-width:0;width:100%" value="' + App.esc(gv.teslim || '') + '"></div></div>' +
      '<button class="ikincil genis" id="gvDagit">Konuları dağıt</button>' +
      '<div class="yatay"><table class="izgara"><tr><th>Öğrenci</th><th>Konu</th><th>Teslim</th><th>Puan</th></tr>' + s.ogrenciler.map(function (o, ri) {
        var r = gorevSatir(gv, o);
        return '<tr><td class="ad">' + App.esc((o.no ? o.no + ' ' : '') + o.ad) + '</td><td><input data-konu="' + ri + '" value="' + App.esc(r.k || '') + '" placeholder="Ortak konu" style="width:120px"></td>' +
          '<td><button class="isaret" data-tes="' + ri + '" style="border:0;background:none;width:56px;padding:8px 0;font-size:18px">' + (r.t || '–') + '</button></td>' +
          '<td><input type="number" inputmode="decimal" data-puan="' + ri + '" value="' + App.esc(r.p == null ? '' : r.p) + '" style="width:64px"></td></tr>';
      }).join('') + '</table></div><p class="acik" id="gvSay"></p>' +
      '<div class="yanyana"><button class="birincil" id="gvRapor">PDF / Word</button><button class="ikincil tehlike" id="gvSil">Görevi sil</button></div>';
    if (!s.ogrenciler.length) html += '<p class="bos">Bu sınıfta öğrenci yok. <a href="#/sinif/' + s.id + '">Öğrenci listesini ekle</a>.</p>';
    $('#icerik').innerHTML = html;
    function kaydet() { App.yaz('oe_gorev', hepsi); say(); }
    function say() {
      var t = 0, y = []; s.ogrenciler.forEach(function (o) { if (gorevSatir(gv, o).t === '✓') t++; else y.push(o.ad); });
      $('#gvSay').innerHTML = t + ' / ' + s.ogrenciler.length + ' öğrenci teslim etti' + (gv.teslim && gv.teslim < Y.bugun() && y.length ? '. <b style="color:#E05A35">Teslim tarihi geçti</b>, teslim etmeyen: ' + App.esc(y.join(', ')) : '');
    }
    say();
    $('#gvDers').onchange = function () { gv.ders = this.value; kaydet(); };
    $('#gvKonu').oninput = function () { gv.konu = this.value; kaydet(); };
    $('#gvVer').onchange = function () { gv.verilis = this.value; kaydet(); };
    $('#gvTes').onchange = function () { gv.teslim = this.value; kaydet(); };
    $('#gvDagit').onclick = function () {
      var k = Y.satirlar(gv.konu || ''); if (!k.length) return App.bildir('Önce konu yaz');
      s.ogrenciler.forEach(function (o, i) { gorevSatir(gv, o).k = k.length > 1 ? k[i % k.length] : ''; }); kaydet();
      App.bildir(k.length > 1 ? k.length + ' konu öğrencilere sırayla dağıtıldı' : 'Tüm öğrencilere aynı konu verildi');
      gorevDetay(s, gv, hepsi);
    };
    $$('[data-konu]').forEach(function (el) { el.oninput = function () { gorevSatir(gv, s.ogrenciler[+el.getAttribute('data-konu')]).k = el.value; kaydet(); }; });
    $$('[data-puan]').forEach(function (el) { el.oninput = function () { gorevSatir(gv, s.ogrenciler[+el.getAttribute('data-puan')]).p = el.value; kaydet(); }; });
    $$('[data-tes]').forEach(function (el) {
      el.onclick = function () { var r = gorevSatir(gv, s.ogrenciler[+el.getAttribute('data-tes')]); r.t = !r.t ? '✓' : r.t === '✓' ? '✗' : ''; el.textContent = r.t || '–'; kaydet(); };
    });
    $('#gvSil').onclick = function () {
      if (this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Emin misin?'; return; }
      hepsi[s.id] = (hepsi[s.id] || []).filter(function (x) { return x.id !== gv.id; }); App.yaz('oe_gorev', hepsi); App.git('#/gorev/' + s.id);
    };
    $('#gvRapor').onclick = function () {
      var ortak = Y.satirlar(gv.konu || '').length === 1 ? Y.satirlar(gv.konu)[0] : '';
      var rows = [['No', 'Adı Soyadı', 'Konu', 'Teslim', 'Puan']];
      s.ogrenciler.forEach(function (o) { var r = gorevSatir(gv, o); rows.push([o.no || '', o.ad, r.k || ortak, r.t === '✓' ? 'Teslim etti' : r.t === '✗' ? 'Etmedi' : '', r.p || '']); });
      var pr = App.profil();
      App.onizle(s.ad + ' ' + gv.tur + ' takip', [{ t: 'baslik', m: Y.ustBaslik(pr, s.ad + ' ' + (gv.ders ? gv.ders + ' ' : '') + gv.tur + ' Takip Çizelgesi') },
        { t: 'p', m: (ortak ? 'Konu: ' + ortak + '. ' : '') + 'Veriliş tarihi: ' + Y.tarih(gv.verilis) + '. Teslim tarihi: ' + Y.tarih(gv.teslim) + '.' },
        { t: 'tablo', bas: true, g: [9, 26, 35, 16, 14], s: rows, sz: 18 },
        { t: 'imza', k: [{ ad: pr.ogretmen || '', unvan: (gv.ders || pr.brans || '') + ' Öğretmeni' }], kolon: 1 }]);
    };
  }

  // ---------------- Rastgele seçici ----------------
  E.rastgele = function (p) {
    App.ust('Rastgele Öğrenci Seçici', true);
    var l = siniflar(), sid = p[1] || ilkDolu(l), s = l.filter(function (x) { return x.id === sid; })[0];
    $('#icerik').innerHTML = sinifSecici(sid) + (s ? '<div class="secici"><div class="isim" id="isim">?</div><div class="no" id="kalan"></div>' +
      '<button class="birincil buyuk-btn" id="sec">Öğrenci seç</button><p><label class="anahtar" style="display:inline-flex"><input type="checkbox" id="tekrar" checked> Seçilen tekrar gelmesin</label></p></div>' : '');
    bagSinif(null, '#/rastgele');
    if (!s) return;
    var havuz = s.ogrenciler.slice();
    var kalanYaz = function () { $('#kalan').textContent = 'Kalan: ' + havuz.length + ' / ' + s.ogrenciler.length; };
    kalanYaz();
    $('#sec').onclick = function () {
      if (!s.ogrenciler.length) return App.bildir('Sınıfta öğrenci yok');
      if (!havuz.length) { havuz = s.ogrenciler.slice(); App.bildir('Liste yeniden başladı'); }
      var i = Math.floor(Math.random() * havuz.length), o = havuz[i];
      if ($('#tekrar').checked) havuz.splice(i, 1);
      var ie = $('#isim'); ie.textContent = o.ad; ie.classList.remove('don'); void ie.offsetWidth; ie.classList.add('don'); kalanYaz();
    };
  };

  // ---------------- Sınav analizi ----------------
  E.sinav = function (p) {
    App.ust('Sınav Analizi', true);
    var l = siniflar(), sid = p[1] || ilkDolu(l), s = l.filter(function (x) { return x.id === sid; })[0];
    var html = '<p class="acik">Soruların puanını ve öğrenme çıktısını gir, sonra her öğrencinin sorudan aldığı puanı yaz. Soru bazında başarı yüzdesi ve %50 altında kalan çıktılar raporlanır.</p>' + sinifSecici(sid);
    if (!s) { $('#icerik').innerHTML = html; bagSinif(null, '#/sinav'); return; }
    // Bir sınıfta birden çok sınav: ilki eski kayıt anahtarında (sınıf), sonrakiler "sınıf:kimlik" anahtarında
    var hepsi = okuG('oe_sinav', {}), sk = p[2] || '', key = sk ? s.id + ':' + sk : s.id;
    var snListe = Object.keys(hepsi).filter(function (k) { return k === s.id || k.indexOf(s.id + ':') === 0; });
    if (snListe.indexOf(key) < 0) snListe.push(key);
    var a = hepsi[key] || { ad: '1. Dönem 1. Ortak Sınav', ders: App.profil().brans || '', sorular: [{ puan: 10, cikti: '' }, { puan: 10, cikti: '' }, { puan: 10, cikti: '' }, { puan: 10, cikti: '' }, { puan: 10, cikti: '' }], veri: {} };
    html += '<div class="alan"><label>Sınav</label><div class="yanyana"><select id="snSec">' + snListe.map(function (k) {
        var x = hepsi[k] || a, kk = k === s.id ? '' : k.slice(s.id.length + 1);
        return '<option value="' + App.esc(kk) + '"' + (k === key ? ' selected' : '') + '>' + App.esc(x.ad || 'Sınav') + '</option>'; }).join('') +
      '</select></div><div class="yanyana"><button class="ikincil" id="snYeni" type="button">+ Yeni sınav</button>' + (snListe.length > 1 ? '<button class="ikincil" id="snSil" type="button">Bu sınavı sil</button>' : '') + '</div></div>' +
      '<div class="alan"><label>Sınavın adı</label><input id="snAd" value="' + App.esc(a.ad) + '"></div>' +
      '<div class="yatay"><table class="izgara sinav"><tr><th>Soru</th>' + a.sorular.map(function (q, i) { return '<th>' + (i + 1) + '</th>'; }).join('') + '<th>Top.</th></tr>' +
      '<tr><td class="ad">Puanı</td>' + a.sorular.map(function (q, i) { return '<td><input type="number" data-qp="' + i + '" value="' + q.puan + '"></td>'; }).join('') + '<td class="oz" id="maks"></td></tr>' +
      '<tr><td class="ad">Çıktı</td>' + a.sorular.map(function (q, i) { return '<td><input data-qc="' + i + '" value="' + App.esc(q.cikti) + '" placeholder="kod"></td>'; }).join('') + '<td></td></tr>';
    s.ogrenciler.forEach(function (o, ri) {
      var v = a.veri[o.no || o.ad] || [];
      html += '<tr><td class="ad">' + App.esc((o.no ? o.no + ' ' : '') + o.ad) + '</td>' + a.sorular.map(function (q, ci) {
        return '<td><input type="number" inputmode="decimal" data-r="' + ri + '" data-c="' + ci + '" value="' + App.esc(v[ci] == null ? '' : v[ci]) + '"></td>'; }).join('') +
        '<td class="oz" data-top="' + ri + '"></td></tr>';
    });
    html += '<tr><td class="ad"><b>Başarı %</b></td>' + a.sorular.map(function (q, i) { return '<td class="oz" data-yuz="' + i + '"></td>'; }).join('') + '<td class="oz" id="ortYuz"></td></tr></table></div>' +
      '<div class="yanyana"><button class="ikincil" id="qEkle">+ Soru</button><button class="ikincil" id="qSil">− Son soru</button></div>' +
      '<button class="birincil genis" id="snRapor">Analiz raporu (PDF / Word)</button>';
    $('#icerik').innerHTML = html;
    bagSinif(null, '#/sinav');
    // Soru eklenince tablo yeniden çizilmeden hesaplanır: yeni sütunun hücresi henüz yoktur
    function kaydet() { hepsi[key] = a; App.yaz('oe_sinav', hepsi); hesapla(); }
    function gecersiz(v, q) { if (v === '' || v == null) return false; var x = parseFloat(v); return isNaN(x) || x < 0 || x > (parseFloat(q.puan) || 0); }
    function isaretle(el) { var q = a.sorular[+el.getAttribute('data-c')]; var h = q && gecersiz(el.value, q); el.classList.toggle('hatali', !!h); el.title = h ? 'Puan 0 ile ' + q.puan + ' arasında olmalı' : ''; }
    function yaz(sec, t) { var el = $(sec); if (el) el.textContent = t; }
    function hesapla() {
      var maks = a.sorular.reduce(function (t, q) { return t + (parseFloat(q.puan) || 0); }, 0);
      yaz('#maks', maks);
      var girilen = 0, topYuz = 0;
      s.ogrenciler.forEach(function (o, ri) {
        var v = a.veri[o.no || o.ad] || [], t = 0, var_ = false;
        a.sorular.forEach(function (q, ci) { if (v[ci] !== '' && v[ci] != null && !gecersiz(v[ci], q)) { t += parseFloat(v[ci]) || 0; var_ = true; } });
        yaz('[data-top="' + ri + '"]', var_ ? t : '');
        if (var_) { girilen++; topYuz += maks ? t / maks * 100 : 0; }
      });
      a.sorular.forEach(function (q, ci) {
        var t = 0, n = 0;
        s.ogrenciler.forEach(function (o) { var v = (a.veri[o.no || o.ad] || [])[ci]; if (v !== '' && v != null && !gecersiz(v, q)) { t += parseFloat(v) || 0; n++; } });
        var y = n && q.puan ? Math.round(t / (n * q.puan) * 100) : null;
        q.yuzde = y; yaz('[data-yuz="' + ci + '"]', y == null ? '' : y);
      });
      a.ortalama = girilen ? (topYuz / girilen) : null;
      yaz('#ortYuz', a.ortalama == null ? '' : a.ortalama.toFixed(1));
    }
    hesapla();
    $('#snAd').oninput = function () { a.ad = this.value; kaydet(); };
    var snSil = $('#snSil');
    if (snSil) snSil.onclick = function () {
      if (this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.setAttribute('data-zaman', Date.now()); this.textContent = 'Puanlarıyla silinsin mi? Yeniden dokun'; return; }
      if (Date.now() - (+this.getAttribute('data-zaman') || 0) < 400) return;
      delete hepsi[key];
      // İlk sınav silinirse sıradaki sınav ilk anahtara geçer
      if (key === s.id) { var sonraki = snListe.filter(function (k) { return k !== key && hepsi[k]; })[0]; if (sonraki) { hepsi[s.id] = hepsi[sonraki]; delete hepsi[sonraki]; } }
      if (App.yaz('oe_sinav', hepsi)) { App.bildir('Sınav silindi'); App.git('#/sinav/' + s.id); }
    };
    $('#snSec').onchange = function () { App.git('#/sinav/' + s.id + (this.value ? '/' + this.value : '')); };
    $('#snYeni').onclick = function () {
      if (this.disabled) return; this.disabled = true;
      hepsi[key] = a; // açık olan (henüz kaydedilmemiş) sınav da listede kalsın
      var yk = 'n' + Date.now().toString(36), n = snListe.length + 1;
      hepsi[s.id + ':' + yk] = { ad: n + '. sınav', ders: a.ders, sorular: a.sorular.map(function (q) { return { puan: q.puan, cikti: '' }; }), veri: {} };
      if (App.yaz('oe_sinav', hepsi)) App.git('#/sinav/' + s.id + '/' + yk);
    };
    $$('[data-qp]').forEach(function (el) { el.oninput = function () { a.sorular[+el.getAttribute('data-qp')].puan = parseFloat(el.value) || 0; kaydet(); }; });
    $$('[data-qc]').forEach(function (el) { el.oninput = function () { a.sorular[+el.getAttribute('data-qc')].cikti = el.value; kaydet(); }; });
    $$('input[data-r]').forEach(function (el) {
      el.oninput = function () { var o = s.ogrenciler[+el.getAttribute('data-r')], k = o.no || o.ad; (a.veri[k] = a.veri[k] || [])[+el.getAttribute('data-c')] = el.value; isaretle(el); kaydet(); };
      isaretle(el);
    });
    $('#qEkle').onclick = function () { a.sorular.push({ puan: 10, cikti: '' }); kaydet(); E.sinav([null, s.id, sk]); };
    $('#qSil').onclick = function () {
      if (a.sorular.length <= 1) return;
      var ci = a.sorular.length - 1, dolu = Object.keys(a.veri).some(function (k) { var v = (a.veri[k] || [])[ci]; return v !== '' && v != null; });
      if (dolu && this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Puanlar da silinsin mi? Yeniden dokun'; return; }
      a.sorular.pop(); Object.keys(a.veri).forEach(function (k) { if (a.veri[k]) a.veri[k].length = Math.min(a.veri[k].length, ci); }); kaydet(); E.sinav([null, s.id, sk]);
    };
    $('#snRapor').onclick = function () {
      var P = App.profil();
      var qrows = [['Soru', 'Puan', 'Öğrenme Çıktısı', 'Başarı %', 'Durum']];
      a.sorular.forEach(function (q, i) { qrows.push([String(i + 1), String(q.puan), q.cikti || '', q.yuzde == null ? '' : String(q.yuzde), q.yuzde == null ? '' : q.yuzde < 50 ? 'Tekrar edilmeli' : 'Ulaşıldı']); });
      var orows = [['No', 'Adı Soyadı', 'Puan']];
      s.ogrenciler.forEach(function (o, ri) { orows.push([o.no, o.ad, $('[data-top="' + ri + '"]').textContent]); });
      var puanVar = a.sorular.some(function (q) { return q.yuzde != null; });
      var dusuk = a.sorular.map(function (q, i) { return q.yuzde != null && q.yuzde < 50 ? (i + 1) + '. soru' + (q.cikti ? ' (' + q.cikti + ')' : '') : null; }).filter(Boolean);
      App.onizle('Sınav analizi ' + s.ad, [
        { t: 'baslik', m: Y.ustBaslik(P, s.ad + ' ' + (P.brans || '') + ' dersi ' + a.ad + ' analizi') },
        { t: 'tablo', bas: true, g: [10, 10, 44, 14, 22], s: qrows },
        { t: 'p', m: 'Sınıf başarı ortalaması: %' + (a.ortalama == null ? '-' : a.ortalama.toFixed(1)) + '. ' +
          (dusuk.length ? 'Başarı oranı %50’nin altında kalan sorular: ' + dusuk.join(', ') + '. Bu öğrenme çıktılarına yönelik telafi ve tekrar çalışmaları yapılacaktır.' : puanVar ? 'Tüm sorularda başarı oranı %50 ve üzerindedir.' : 'Henüz puan girilmediği için soru başarı oranları hesaplanmadı.') },
        { t: 'tablo', bas: true, g: [15, 60, 25], s: orows },
        { t: 'imza', k: [{ ad: P.ogretmen || '', unvan: (P.brans || '') + ' Öğretmeni' }], kolon: 1 }
      ]);
    };
  };

  // ---------------- Ders programı ----------------
  var GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
  // Fotoğraf ya da PDF'ten ders programı: gün başlıkları ve ders saatleri bulunur, her yazı en yakın gün ve saate yerleşir.
  // Günler sütunda (satırlar saat) ya da satırda (sütunlar ders saati, e-Okul çıktısı gibi) olabilir.
  // aSc gibi programlar iki harf kullanır: Pa, Sa, Ça, Pe, Cu (iki harfli olanlar yalnız tek başına yazıldığında gün sayılır)
  var GUN_RE = [/^(pazartesi|pzt|p\.?tesi)\b/, /^(salı|sali|sal)\b/, /^(çarşamba|carsamba|çar|car)\b/, /^(perşembe|persembe|per)\b/, /^(cuma|cum)\b/];
  var GUN_IKI = ['pa', 'sa', 'ça', 'pe', 'cu'];
  function gunBul(t) {
    t = t.toLocaleLowerCase('tr-TR').trim();
    for (var i = 0; i < 5; i++) if (GUN_RE[i].test(t)) return i;
    var k = t.replace(/[^a-zçğıöşü]/g, ''); return t.length <= 3 ? GUN_IKI.indexOf(k) : -1;
  }
  function programOku(l) {
    l = (l || []).map(function (x) { var h = +x.h || 20; return { t: String(x.t || '').trim(), x: +x.x || 0, y: +x.y || 0, h: h, w: +x.w || Math.max(10, String(x.t || '').length * h * 0.5) }; }).filter(function (x) { return x.t; });
    var gunler = [];
    l.forEach(function (x) { var gi = gunBul(x.t); if (gi >= 0 && !gunler.some(function (g) { return g.gi === gi; })) gunler.push({ gi: gi, x: x.x + x.w / 2, y: x.y, el: x }); });
    if (gunler.length < 3) return { hata: 'gun' };
    var xs = gunler.map(function (g) { return g.x; }), ys = gunler.map(function (g) { return g.y; });
    var gunSutun = Math.max.apply(null, xs) - Math.min.apply(null, xs) > Math.max.apply(null, ys) - Math.min.apply(null, ys);
    gunler.sort(function (a, b) { return gunSutun ? a.x - b.x : a.y - b.y; });
    var gpoz = function (g) { return gunSutun ? g.x : g.y; };
    var gunAra = gunler.length > 1 ? (gpoz(gunler[gunler.length - 1]) - gpoz(gunler[0])) / (gunler.length - 1) : 100;
    // Saat etiketleri: "08:30", "8.30-9.10", "1. ders"
    var saatler = [];
    l.forEach(function (x) {
      if (gunler.some(function (g) { return g.el === x; })) return;
      var m = x.t.match(/^(\d{1,2})[:.](\d{2})/), n = x.t.match(/^(\d{1,2})\s*\.?\s*(ders|saat)\b/i);
      if (!m && !n) return;
      var poz = gunSutun ? x.y : x.x + x.w / 2, var_ = saatler.filter(function (s) { return Math.abs(s.p - poz) < x.h * 0.8; })[0];
      var saat = m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
      if (var_) { if (saat && !var_.saat) var_.saat = saat; var_.el.push(x); return; }
      saatler.push({ p: poz, saat: saat, el: [x] });
    });
    saatler = saatler.filter(function (s) { return gunSutun ? s.el[0].x < Math.min.apply(null, xs) : s.el[0].y < Math.min.apply(null, ys); });
    if (saatler.length < 2) return { hata: 'saat' };
    saatler.sort(function (a, b) { return a.p - b.p; });
    var satirH = (saatler[saatler.length - 1].p - saatler[0].p) / Math.max(1, saatler.length - 1);
    var ilk = gpoz(gunler[0]) - gunAra / 2, son = gpoz(gunler[gunler.length - 1]) + gunAra / 2;
    var kutu = {};
    l.forEach(function (x) {
      if (gunler.some(function (g) { return g.el === x; }) || saatler.some(function (s) { return s.el.indexOf(x) >= 0; })) return;
      if (/^(saat|gün|günler|ders|öğretmen|haftalık|program)/i.test(x.t)) return;
      var gp = gunSutun ? x.x + x.w / 2 : x.y, sp = gunSutun ? x.y : x.x + x.w / 2;
      // Yalnız tablo içi: ilk günün üstündeki (ders numaraları, başlık) ve son günün altındaki (imza, program adı) yazılar atılır
      if (gp < ilk || gp > son) return;
      if (sp < saatler[0].p - satirH * 0.6 || sp > saatler[saatler.length - 1].p + satirH * 0.6) return;
      var g = gunler.slice().sort(function (a, b) { return Math.abs(gpoz(a) - gp) - Math.abs(gpoz(b) - gp); })[0];
      // Birleşik kutu: yazı iki saatin tam ortasındaysa iki saate de yazılır
      var si = [];
      for (var i = 0; i < saatler.length; i++) {
        if (Math.abs(saatler[i].p - sp) <= satirH * 0.3) si = [i];
        else if (i + 1 < saatler.length && Math.abs((saatler[i].p + saatler[i + 1].p) / 2 - sp) <= satirH * 0.15) si = [i, i + 1];
        if (si.length) break;
      }
      if (!si.length) { var en = saatler.map(function (s, j) { return { j: j, d: Math.abs(s.p - sp) }; }).sort(function (a, b) { return a.d - b.d; })[0]; if (en.d > Math.max(satirH * 0.6, x.h)) return; si = [en.j]; }
      // Sınıf adı (6A, 6/A, 6-A) ve ardındaki okul kısaltması (6/A İHO) korunur; "SINIFI" yazısı atılır; sınıf adı olmayan yazı (BİLTEK) ders adıdır
      var mm = x.t.match(/\b(\d{1,2})\s*[-\/.]?\s*([A-ZÇĞİÖŞÜ])\b(?:\s+([A-ZÇĞİÖŞÜ]{2,}))?/), sinif = mm ? mm[1] + mm[2] + (mm[3] && !/^SINIF/.test(mm[3]) ? ' ' + mm[3] : '') : '';
      si.forEach(function (j) { var k = g.gi + '-' + j; kutu[k] = kutu[k] || { sinif: [], diger: [] }; if (sinif) { if (kutu[k].sinif.indexOf(sinif) < 0) kutu[k].sinif.push(sinif); } else if (kutu[k].diger.indexOf(x.t) < 0) kutu[k].diger.push(x.t); });
    });
    var hucre = {}, dolu = 0;
    Object.keys(kutu).forEach(function (k) { var c = kutu[k], v = c.sinif.length ? c.sinif.join(' ') : c.diger.join(' '); if (v) { hucre[k] = v; dolu++; } });
    return { gunSutun: gunSutun, saatler: saatler.map(function (s) { return s.saat || ''; }), hucre: hucre, dolu: dolu };
  }
  App.programOku = programOku;
  var PROG_TASLAK = null;
  // "Paz" Pazar sanılır: Türkçede yerleşik kısaltmalar
  var GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
  E.program = function () {
    App.ust('Ders Programım', true);
    var taslak = PROG_TASLAK, d = taslak || okuG('oe_program', { saat: 8, hucre: {}, saatler: ['08:30', '09:20', '10:10', '11:00', '11:50', '13:00', '13:50', '14:40', '15:30', '16:20'] });
    if (!d.hucre || typeof d.hucre !== 'object' || Array.isArray(d.hucre)) d.hucre = {};
    if (!Array.isArray(d.saatler)) d.saatler = ['08:30', '09:20', '10:10', '11:00', '11:50', '13:00', '13:50', '14:40', '15:30', '16:20'];
    var bugunIdx = (new Date().getDay() + 6) % 7;
    var html = (taslak ? '<div class="kart vurgu"><b>Fotoğraftan ya da PDF’den okunan program</b><p>Henüz kaydedilmedi. Yanlış olan kutuyu düzelt, sonra Kaydet’e bas.</p><div class="yanyana"><button class="birincil" id="pTaslakKaydet">Kaydet</button><button class="ikincil" id="pTaslakIptal">Vazgeç</button></div></div>' : '') +
      '<p class="acik">Her hücreye o saatte girdiğin sınıfı yaz (ör. 7/A).</p><div class="yatay"><table class="izgara program"><tr><th>Saat</th>' +
      GUNLER.map(function (g, i) { return '<th' + (i === bugunIdx ? ' class="bugun"' : '') + '>' + (GUN_KISA[i] || g.slice(0, 3)) + '</th>'; }).join('') + '</tr>';
    for (var s = 0; s < d.saat; s++) {
      html += '<tr><td class="ad"><input data-saat="' + s + '" value="' + App.esc(d.saatler[s] || '') + '" style="font-weight:600;font-size:12px"></td>' + GUNLER.map(function (g, gi) {
        return '<td><input data-h="' + gi + '-' + s + '" value="' + App.esc(d.hucre[gi + '-' + s] || '') + '"></td>'; }).join('') + '</tr>';
    }
    html += '</table></div><div class="yanyana"><button class="ikincil" id="sEkle">+ Ders saati</button><button class="ikincil" id="sAz">− Ders saati</button></div>' +
      (window.Android && window.Android.fotoOku ? '<button class="ikincil genis" id="pFoto" style="margin-bottom:10px">Fotoğraftan ya da PDF’den oku</button>' : '') +
      '<button class="birincil genis" id="pRapor">PDF / Word çıktısı</button>' +
      '<button class="ikincil tehlike genis" id="pTemizle" style="margin-top:10px">Programı temizle</button>';
    $('#icerik').innerHTML = html;
    var kaydet = function () { if (!taslak) App.yaz('oe_program', d); };
    if (taslak) {
      $('#pTaslakKaydet').onclick = function () { PROG_TASLAK = null; App.yaz('oe_program', d); App.bildir('Ders programı kaydedildi'); E.program(); };
      $('#pTaslakIptal').onclick = function () { PROG_TASLAK = null; App.bildir('Okunan program kaydedilmedi'); E.program(); };
    }
    $$('[data-h]').forEach(function (el) { el.oninput = function () { d.hucre[el.getAttribute('data-h')] = el.value; kaydet(); }; });
    $$('[data-saat]').forEach(function (el) { el.oninput = function () { d.saatler[+el.getAttribute('data-saat')] = el.value; kaydet(); }; });
    // Temizle: ikinci dokunuşta onaylanır, saatler kalır
    $('#pTemizle').onclick = function () {
      if (this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Emin misin? Bütün dersler silinecek (tekrar dokun)'; return; }
      d.hucre = {}; kaydet(); App.bildir('Ders programı temizlendi'); E.program();
    };
    if ($('#pFoto')) $('#pFoto').onclick = function () {
      var dolu = Object.keys(d.hucre).some(function (k) { return String(d.hucre[k] || '').trim(); });
      if (dolu && this.getAttribute('data-onay') !== '1') { this.setAttribute('data-onay', '1'); this.textContent = 'Okunan program bunun yerine yazılacak. Devam için tekrar dokun'; return; }
      window.onFotoHata = function (m) { App.bildir(m); };
      window.onFotoOkundu = function (json) {
        var r = null; try { r = App.programOku(JSON.parse(json)); } catch (e) { }
        if (!r || r.hata === 'gun') return App.bildir('Gün adları (Pazartesi, Salı… ya da Pa, Sa…) okunamadı. Günlerin yazdığı kenar da görünecek şekilde çek.');
        if (r.hata === 'saat') return App.bildir('Ders saatleri (08:30 ya da 1. ders) okunamadı. Saatlerin yazdığı kenar da görünecek şekilde çek.');
        if (!r.dolu) return App.bildir('Günler ve saatler bulundu ama tabloda ders okunamadı. Daha yakından ve düz çek.');
        // Okunan program önce gösterilir; öğretmen düzeltip Kaydet'e basınca yazılır
        var t = JSON.parse(JSON.stringify(d));
        t.saat = r.saatler.length; t.saatler = r.saatler.map(function (x, i) { return x || d.saatler[i] || ''; }).concat(d.saatler.slice(r.saatler.length)); t.hucre = r.hucre;
        PROG_TASLAK = t; E.program();
        App.bildir(r.dolu + ' ders okundu. Kontrol et, sonra Kaydet’e bas.');
      };
      window.Android.fotoOku();
    };
    $('#sEkle').onclick = function () { if (d.saat < 12) { d.saat++; kaydet(); E.program(); } };
    $('#sAz').onclick = function () { if (d.saat > 1) { d.saat--; kaydet(); E.program(); } };
    $('#pRapor').onclick = function () {
      var rows = [['Saat'].concat(GUNLER)];
      for (var s2 = 0; s2 < d.saat; s2++) rows.push([(s2 + 1) + '. ders\n' + (d.saatler[s2] || '')].concat(GUNLER.map(function (g, gi) { return d.hucre[gi + '-' + s2] || ''; })));
      var P = App.profil();
      App.onizle('Ders programı', [{ t: 'baslik', m: Y.ustBaslik(P, (P.ogretmen || '') + ' haftalık ders programı') }, { t: 'tablo', bas: true, ortala: true, s: rows }]);
    };
  };

  // ---------------- Ek ders hesaplama ----------------
  E.ekders = function () {
    App.ust('Ek Ders Hesapla', true);
    var d = okuG('oe_ekders', { haftalik: '', hafta: '4', dyk: '', ucret: '', dykUcret: '', vergi: '15' });
    $('#icerik').innerHTML = '<p class="acik">Ek ders ücretleri her yıl Ocak ve Temmuz’da memur maaş katsayısına göre değişir. Güncel brüt saat ücretini maaş bordrondan veya MEB duyurusundan gir.</p>' +
      [['haftalik', 'Haftalık ek ders saati (maaş karşılığı dışındaki)'], ['hafta', 'Ayda kaç hafta'], ['dyk', 'Aylık DYK / kurs ders saati'],
       ['ucret', 'Gündüz ek ders brüt saat ücreti (TL)'], ['dykUcret', 'DYK brüt saat ücreti (TL, genelde gündüzün 2 katı)'], ['vergi', 'Gelir vergisi dilimi (%)']].map(function (a) {
        return '<div class="alan"><label>' + a[1] + '</label><input type="number" inputmode="decimal" id="e_' + a[0] + '" value="' + App.esc(d[a[0]]) + '"></div>';
      }).join('') + '<div class="sonuc-kutu"><div>Brüt toplam</div><div class="deger" id="brut">-</div><div style="margin-top:8px">Tahmini net (gelir vergisi ve %0,759 damga vergisi düşülerek)</div><div class="deger" id="net">-</div></div>' +
      '<p class="ipucu">Hesap yaklaşıktır; vergi istisnası, emekli keseneği gibi kalemler bordroda farklılık gösterebilir.</p>';
    var hesapla = function () {
      ['haftalik', 'hafta', 'dyk', 'ucret', 'dykUcret', 'vergi'].forEach(function (k) { d[k] = $('#e_' + k).value; });
      App.yaz('oe_ekders', d);
      var n = function (x) { return parseFloat(String(x).replace(',', '.')) || 0; };
      var brut = n(d.haftalik) * n(d.hafta) * n(d.ucret) + n(d.dyk) * n(d.dykUcret);
      var net = brut * (1 - n(d.vergi) / 100 - 0.00759);
      var tl = function (x) { return x.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; };
      $('#brut').textContent = brut ? tl(brut) : '-'; $('#net').textContent = brut ? tl(net) : '-';
    };
    $$('#icerik input').forEach(function (el) { el.oninput = hesapla; });
    hesapla();
  };
})();
