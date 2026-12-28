(function () {
  'use strict';

  var Y = Sablonlar.yardimci;
  var A = window.Android || null;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  // ---------- Depolama ----------
  // Eski sürümlerde ayrık (NFD) kaydedilmiş Türkçe harfler okunurken birleşik biçime çevrilir
  function oku(k, d) { try { var v = localStorage.getItem(k); if (v && v.normalize) v = v.normalize('NFC'); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  // Telefonda yer kalmadıysa kayıt sessizce kaybolmaz: açık uyarı çıkar, eski kayıt olduğu gibi kalır
  function yaz(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { depoDolu(); return false; }
  }
  var DEPO_MESAJ = 'Kaydedilemedi: uygulamanın kayıt yeri doldu. Kullanmadığın eski belgeleri Evraklarım’dan sil, sonra yeniden kaydet. Önceki kayıtların bozulmadı.';
  function depoDolu() {
    depoDolu.son = Date.now();
    try {
      bildir(DEPO_MESAJ);
      // Uyarı içeriğin dışında durur: ekran yeniden çizilince silinmez, sayfa değişince kalkar
      var d = document.getElementById('depoUyari');
      if (!d) { d = document.createElement('div'); d.id = 'depoUyari'; d.className = 'bilgi-cip uyari depo-uyari'; d.setAttribute('role', 'alert'); d.textContent = DEPO_MESAJ; document.body.appendChild(d);
        var kaldir = function (e) { if (e && e.type === 'hashchange' && Date.now() - depoDolu.son < 1500) return; window.removeEventListener('hashchange', kaldir); if (d.parentNode) d.parentNode.removeChild(d); }; window.addEventListener('hashchange', kaldir); d.onclick = kaldir; }
    } catch (e) { }
  }
  // Bozuk bir kayıt (ör. yanlış yedek) uygulamayı boş ekranda bırakmasın: türü uymayan kayıt varsayılana düşer
  function okuT(k, d) { var v = oku(k, d); return (Array.isArray(d) ? Array.isArray(v) : (v && typeof v === 'object' && !Array.isArray(v))) ? v : d; }
  var P = okuT('oe_profil', { egitimYili: '2026-2027', unvan: 'Öğretmeni' });
  // Sınıflarım'a önceki sürümlerde eklenip profilde olmayan sınıflar bir kez profile alınır (evraklardaki sınıf listesi profilden okunur)
  (function () {
    if (oku('oe_sinif_aktarildi', false)) return;
    var nrm = function (x) { return String(x || '').toLocaleUpperCase('tr-TR').replace(/[^0-9A-ZÇĞİÖŞÜ]/g, ''); };
    var pl = String(P.siniflar || '').split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean), pn = pl.map(nrm), ek = false;
    okuT('oe_siniflar', []).forEach(function (s) { if (s && s.ad && pn.indexOf(nrm(s.ad)) < 0) { pl.push(s.ad); pn.push(nrm(s.ad)); ek = true; } });
    if (ek) { P.siniflar = pl.join(', '); yaz('oe_profil', P); }
    yaz('oe_sinif_aktarildi', true);
  })();
  // Belge kimliği ve şablon adı yalnız harf, rakam, - ve _ olabilir (yedekten gelen kayıtla sayfaya kod sızmasın)
  var GUVENLI_ID = /^[A-Za-z0-9_-]{1,60}$/;
  var BELGELER = okuT('oe_belgeler', []).filter(function (b) { return b && typeof b === 'object' && GUVENLI_ID.test(b.sablon) && GUVENLI_ID.test(b.id); });
  var OZEL = okuT('oe_takvim', []);
  var AYAR = okuT('oe_ayar', { hatirlatma: true, izinIstendi: false });

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function bildir(m) {
    // Kayıt yeri dolduysa hemen ardından gelen "Kaydedildi" gibi bildirimler gösterilmez
    if (m !== DEPO_MESAJ && depoDolu.son && Date.now() - depoDolu.son < 3000) return;
    if (A && A.toast) { A.toast(m); return; }
    var t = $('#toast'); t.textContent = m; t.classList.add('acik');
    clearTimeout(bildir._t); bildir._t = setTimeout(function () { t.classList.remove('acik'); }, 2500);
  }
  var ZORUNLU = ['ogretmen', 'kademe', 'brans', 'okul', 'il', 'ilce', 'mudur'];
  function profilTamam() { return ZORUNLU.every(function (k) { return P[k] && String(P[k]).trim(); }); }

  // ---------- İkonlar ----------
  var KAT_IK = {
    'Belirli Gün ve Haftalar': 'bayrak',
    'Toplantılar': 'zumre', 'Görüşme Formları': 'sohbet', 'Sınıf Rehberliği': 'pusula', 'Kulüp Evrakları': 'bayrak',
    'Maarif Evrakları': 'maarif', 'Planlar': 'yillik', 'Evraklar': 'belgelerim', 'Sınıf İşlemleri': 'sinif',
    'Takvim ve Diğer': 'takvim', 'Dilekçeler': 'kalem', 'Aday Öğretmenlik': 'fidan', 'Diğer Evraklar': 'klasor',
    'Rehberlik Araçları': 'pusula', 'Değerler Eğitimi': 'kalp'
  };
  function ikon(k, cls) { return window.ikonSvg(IKON[k] ? k : (KAT_IK[k] || 'belgelerim'), cls); }
  var CHEV = '<svg viewBox="0 0 24 24" class="chev"><path d="M9.5 6l6 6-6 6"/></svg>';
  var BOLUM_IK = ['maarif', 'yillik', 'belgelerim', 'sinif', 'takvim'];

  // ---------- Yönlendirme ----------
  var durum = { sablon: null, degerler: null, kirli: {}, belgeId: null };
  var yigin = [], ilkKurulum = false;

  function git(h) { if (location.hash === h) ciz(); else location.hash = h; }
  window.onAndroidBack = function () {
    if (document.body.classList.contains('cek-acik')) { cekmece(false); return true; }
    var h = location.hash || '#/';
    if (h === '#/' || h === '#') return false;
    // İlk kurulumdaki karakter sayfasının arkasında sayfa yok: geri tuşu ana sayfaya götürür
    if (h === '#/karakter/ilk') { yigin = []; location.replace('#/'); return true; }
    history.back();
    return true;
  };
  window.addEventListener('hashchange', function () { ciz(); });

  function yonBul(h) {
    var n = yigin.length;
    if (n > 1 && yigin[n - 2] === h) { yigin.pop(); return 'geri'; }
    if (n && yigin[n - 1] === h) return 'sol';
    yigin.push(h);
    if (yigin.length > 60) yigin.shift();
    return n ? 'ileri' : 'sol';
  }

  function ciz() {
    var h = (location.hash || '#/').slice(1) || '/';
    var parca = h.split('/').filter(Boolean).map(decodeURIComponent);
    var ekran = parca[0] || '';
    var yon = yonBul(h);
    if (ekran === 'onizle' && yon === 'ileri') yon = 'yukari';
    cekmece(false);
    window.scrollTo(0, 0);
    var ic = document.getElementById('icerik');
    ic.className = ''; void ic.offsetWidth; ic.className = 'anim-' + yon;
    document.body.classList.toggle('onizleme-modu', ekran === 'onizle' || ekran === 'dosya-toplu' || ekran === 'tum-planlar');
    document.body.classList.toggle('onizle-ekrani', ekran === 'onizle');
    document.body.classList.toggle('asistan-ekr', ekran === 'asistan');
    cekmeceIsaretle(h);
    try { altSekme(ekran); } catch (e) { }
    // Uzun yazı kutuları (sınıf listesi, notlar) içeriği kadar uzar: kutunun içinde kaydırma gerekmez, sayfa kayar
    setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('#icerik textarea'), function (t) { if (t.offsetParent && t.scrollHeight > t.clientHeight + 2) boyut(t); }); }, 0);
    if (ekran === 'gunler') return gunlerEkrani();
    if (ekran === 'asistan') return sohbetEkrani();
    if (ekran === 'form') return formEkrani(parca[1], parca[2], parca[3]);
    if (ekran === 'onizle') return onizleEkrani();
    if (ekran === 'belgeler') return belgelerEkrani();
    if (ekran === 'takvim') return takvimEkrani();
    if (ekran === 'profil') return profilEkrani();
    if (ekran === 'karakter') return karakterEkrani(parca[1] === 'ilk');
    if (ekran === 'bolum') return bolumEkrani(+parca[1] || 0);
    if (App.ekranlar[ekran]) return App.ekranlar[ekran](parca);
    return anaEkran();
  }

  // Üst çubuk: ana ekranlarda menü, alt ekranlarda geri düğmesi
  function ust(baslik, geri, sag) {
    document.body.classList.toggle('ana', !geri);
    // Alt sayfalarda solda geri ve anasayfa tuşları; menü yalnızca anasayfada
    $('#ust').innerHTML = '<button class="ust-btn" id="ustSol" aria-label="' + (geri ? 'Geri' : 'Menü') + '">' + window.ikonSvg(geri ? 'geri' : 'menu', 'ui') + '</button>' +
      (geri ? '<button class="ust-btn ust-ev" id="ustEv" aria-label="Anasayfa">' + window.ikonSvg('ev', 'ui') + '</button>' : '') +
      '<h1' + (String(baslik || '').length > 24 ? ' class="uzun"' : '') + '>' + esc(baslik) + '</h1>' + (sag != null ? sag : '');
    $('#ustSol').onclick = function () { if (!geri) return cekmece(true); if (history.length > 1) history.back(); else git('#/'); };
    if ($('#ustEv')) $('#ustEv').onclick = function () { git('#/'); };
  }
  window.addEventListener('scroll', function () {
    var u = document.getElementById('ust'); if (u) u.classList.toggle('golgeli', window.scrollY > 6);
  }, { passive: true });

  // ---------- Tema ----------
  var koyuSorgu = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function temaUygula() {
    var t = AYAR.tema || 'acik', koyu = t === 'koyu' || (t === 'sistem' && koyuSorgu && koyuSorgu.matches);
    document.documentElement.setAttribute('data-tema', koyu ? 'koyu' : 'acik');
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = koyu ? '#15121F' : '#FAF7F2';
    if (A && A.setDarkBars) try { A.setDarkBars(koyu); } catch (e) { }
  }
  if (koyuSorgu && koyuSorgu.addEventListener) koyuSorgu.addEventListener('change', temaUygula);
  temaUygula();

  // ---------- Yan menü ----------
  // Menüdeki karakter: ayakta hafifçe nefes alır, ara ara göz kırpar ve kendine özgü küçük bir hareket yapar. Yalnız menü açıkken çalışır
  var KARAKTERLER = []; for (var ki = 1; ki <= 26; ki++) KARAKTERLER.push('k' + (ki < 10 ? '0' : '') + ki);
  // 3D karakterler (Meshy GLB): seçicide küçük resmi, çekmecede modeli gösterilir
  // kalca, diz, boyun: modelin eklem yükseklikleri (boyun yüzdesi); kol: eli yukarıda tutan bir kolu var mı; otur: oturabilir mi; ozel: kendine özgü hareketi (karakter3d.js OZEL)
  var KARAKTER_3D = {
    m01: { ozel: 'sise', yol: 'karakter/3d/m01.glb', kalca: .47, diz: .27, boyun: .80, kol: true },
    m02: { ozel: 'kitap', yol: 'karakter/3d/m02.glb', kalca: .49, diz: .28, boyun: .815, kol: false },
    m03: { ozel: 'dans', yol: 'karakter/3d/m03.glb', kalca: .40, diz: .20, boyun: .76, kol: false },
    m04: { ozel: 'omuz', yol: 'karakter/3d/m04.glb', kalca: .53, diz: .28, boyun: .80, kol: false },
    // Bacakları çapraz duruyor, bacaklar ayrılamadığı için oturmaz
    m05: { ozel: 'egil', yol: 'karakter/3d/m05.glb', kalca: .52, diz: .27, boyun: .83, kol: false, otur: false },
    m06: { ozel: 'topuk', yol: 'karakter/3d/m06.glb', kalca: .48, diz: .27, boyun: .81, kol: false },
    m07: { ozel: 'kitap', yol: 'karakter/3d/m07.glb', kalca: .53, diz: .28, boyun: .80, kol: false },
    m08: { ozel: 'gul', yol: 'karakter/3d/m08.glb', kalca: .48, diz: .26, boyun: .81, kol: false },
    m09: { ozel: 'dans', yol: 'karakter/3d/m09.glb', kalca: .51, diz: .28, boyun: .81, kol: false },
    m10: { ozel: 'ritim', yol: 'karakter/3d/m10.glb', kalca: .49, diz: .27, boyun: .82, kol: false },
    m11: { ozel: 'topuk', yol: 'karakter/3d/m11.glb', kalca: .50, diz: .27, boyun: .81, kol: false },
    m12: { ozel: 'gul', yol: 'karakter/3d/m12.glb', kalca: .49, diz: .27, boyun: .81, kol: false },
    m13: { ozel: 'kitap', yol: 'karakter/3d/m13.glb', kalca: .50, diz: .27, boyun: .81, kol: false },
    m14: { ozel: 'zipla', yol: 'karakter/3d/m14.glb', kalca: .47, diz: .27, boyun: .82, kol: false },
    m15: { ozel: 'egil', yol: 'karakter/3d/m15.glb', kalca: .49, diz: .27, boyun: .81, kol: false },
    // Kedi: insan gibi oturmaz, küçük boyda başını çevirir
    m16: { ozel: 'kedi', yol: 'karakter/3d/m16.glb', kalca: .3, diz: .1, boyun: .47, basX: -.12, kol: false, otur: false, hayvan: true, olcek: .55 },
    m17: { ozel: 'esne', yol: 'karakter/3d/m17.glb', kalca: .49, diz: .27, boyun: .81, kol: false },
    m18: { ozel: 'omuz', yol: 'karakter/3d/m18.glb', kalca: .50, diz: .27, boyun: .80, kol: false },
    m19: { ozel: 'gul', yol: 'karakter/3d/m19.glb', kalca: .50, diz: .27, boyun: .80, kol: false },
    m20: { ozel: 'ritim', yol: 'karakter/3d/m20.glb', kalca: .50, diz: .27, boyun: .79, kol: false }
  };
  KARAKTERLER = Object.keys(KARAKTER_3D).concat(KARAKTERLER);
  var KARAKTER_HAREKET = ['salla', 'zipla', 'egil', 'kitap', 'bak', 'sek'];
  // Her karakterde başın dönme noktası (boyun): resmin genişliğine ve boyuna göre yüzde
  var KARAKTER_BAS = { k01: [69.7, 17.0], k02: [66.7, 16.7], k03: [68.8, 16.2], k04: [62.0, 18.3], k05: [52.1, 17.5], k06: [61.2, 17.2], k07: [58.8, 18.0], k08: [54.5, 16.2], k09: [71.4, 16.7], k10: [64.3, 16.3], k11: [61.8, 16.5], k12: [62.3, 19.8], k13: [62.5, 16.2], k14: [65.1, 16.8], k15: [64.3, 18.5], k16: [51.9, 17.2], k17: [74.4, 17.8], k18: [61.5, 18.3], k19: [57.7, 17.8], k20: [44.6, 18.5], k21: [72.9, 17.8], k22: [58.1, 18.3], k23: [57.4, 19.0], k24: [54.3, 18.3], k25: [42.6, 21.7], k26: [45.2, 18.3] };
  var karakterZaman = null;
  function karakterHtml() {
    var k = AYAR.karakter; if (!k || KARAKTERLER.indexOf(k) < 0) return '';
    // Baş ayrı katmandır: resmin boyun çizgisinin üstü kesilip boyundan döndürülür (başı eğme, onaylama, bakma); göz kırpma bu katmanda olur
    if (KARAKTER_3D[k]) return '<div class="karakter k3d" data-alt="60" aria-hidden="true"><img class="kr-yedek" src="karakter/' + k + '.webp" alt=""></div>';
    var b = KARAKTER_BAS[k] || [55, 18], src = 'karakter/' + k;
    return '<div class="karakter h-' + KARAKTER_HAREKET[(+k.slice(1) - 1) % KARAKTER_HAREKET.length] + '" aria-hidden="true" style="--bx:' + b[0] + '%;--by:' + b[1] + '%"><div class="kr-govde"><div class="kr-resim">' +
      '<img class="kr-tum" src="' + src + '.webp" alt=""><div class="kr-bas"><img class="kr-acik" src="' + src + '.webp" alt=""><img class="kr-kapali" src="' + src + '-kapali.webp" alt=""></div></div></div></div>';
  }
  function karakterCanlandir(ac) {
    clearTimeout(karakterZaman); karakterZaman = null;
    if (window.Karakter3D) window.Karakter3D.kapat();
    var el = document.querySelector('#cekUst .karakter'); if (!ac || !el) return;
    if (KARAKTER_3D[AYAR.karakter]) { if (window.Karakter3D) window.Karakter3D.ac(el, KARAKTER_3D[AYAR.karakter]); return; }
    var kirp = function (sonra) { el.classList.add('kirp'); setTimeout(function () { el.classList.remove('kirp'); if (sonra) setTimeout(sonra, 160); }, 190); };
    var dongu = function () {
      var r = Math.random();
      if (r < .5) { el.classList.remove('oyna'); void el.offsetWidth; el.classList.add('oyna'); }
      if (r < .3) kirp(function () { kirp(); }); else kirp();
      karakterZaman = setTimeout(dongu, 1800 + Math.random() * 2200);
    };
    karakterZaman = setTimeout(dongu, 500);
  }
  function cekmece(ac) {
    var b = document.body, acik = b.classList.contains('cek-acik');
    if (ac === acik) return;
    if (ac) cekmeceDoldur();
    karakterCanlandir(ac);
    b.classList.toggle('cek-acik', ac);
    $('#cekmece').setAttribute('aria-hidden', ac ? 'false' : 'true');
  }
  function cekmeceDoldur() {
    var ad = P.ogretmen || 'Öğretmen', bas = ad.trim().charAt(0).toLocaleUpperCase('tr-TR') || 'Ö';
    var kh = karakterHtml();
    $('#cekUst').classList.toggle('karakterli', !!kh);
    $('#cekUst').innerHTML = kh + (kh ? '' : '<div class="avatar">' + esc(bas) + '</div>') + '<b>' + esc(ad) + '</b><span>' +
      esc([P.brans, P.okul].filter(Boolean).join(' · ') || 'Profilini doldurmak için dokun') + '</span>';
    $('#cekUst').onclick = function () { git('#/profil'); };
    var l = [
      ['#/', 'ev', 'Ana sayfa'], ['#/asistan', 'sohbet', 'Asistana sor'], ['#/belgeler', 'belgelerim', 'Evraklarım'], ['#/takvim', 'takvim', 'Takvim ve ajanda'],
      ['#/siniflar', 'sinif', 'Sınıflarım'], ['#/grup/kulup', 'bayrak', 'Kulüp evrakları'], ['#/gunler', 'takvim', 'Belirli gün ve haftalar'], ['#/program', 'program', 'Ders programım'], ['#/profil', 'profil', 'Profil ve okul bilgileri']
    ];
    var h = l.map(function (x) { return '<a href="' + x[0] + '" data-h="' + x[0] + '">' + window.ikonSvg(x[1]) + x[2] + '</a>'; }).join('');
    h += '<div class="cek-baslik">EVRAK BÖLÜMLERİ</div>';
    App.menu.forEach(function (bol, i) {
      h += '<a href="#/bolum/' + i + '" data-h="#/bolum/' + i + '" class="r' + (i % 5) + '">' + window.ikonSvg(BOLUM_IK[i] || 'klasor') + esc(bol.ad) + '</a>';
    });
    var koyu = document.documentElement.getAttribute('data-tema') === 'koyu';
    h += '<button type="button" class="tema-dugme" id="temaDugme">' + window.ikonSvg('gunluk') + '<span>Koyu tema</span><i class="anahtar-i' + (koyu ? ' acik' : '') + '"></i></button>';
    $('#cekListe').innerHTML = h;
    $('#temaDugme').onclick = function () {
      var k = document.documentElement.getAttribute('data-tema') !== 'koyu';
      AYAR.tema = k ? 'koyu' : 'acik'; yaz('oe_ayar', AYAR); temaUygula();
      this.querySelector('.anahtar-i').classList.toggle('acik', k);
    };
    cekmeceIsaretle((location.hash || '#/').slice(1) || '/');
  }
  function cekmeceIsaretle(h) {
    Array.prototype.forEach.call(document.querySelectorAll('#cekListe a'), function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-h') === '#' + h);
    });
  }
  (function () {
    $('#perde').onclick = function () { cekmece(false); };
    var x0 = null, y0 = 0, mod = '';
    document.addEventListener('touchstart', function (e) {
      var t = e.touches[0], acik = document.body.classList.contains('cek-acik');
      if (document.body.classList.contains('onizleme-modu')) { x0 = null; return; }
      if (!acik && t.clientX < 22) { x0 = t.clientX; y0 = t.clientY; mod = 'ac'; }
      else if (acik) { x0 = t.clientX; y0 = t.clientY; mod = 'kapa'; }
      else x0 = null;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0);
      if (dy < 60) { if (mod === 'ac' && dx > 50) cekmece(true); if (mod === 'kapa' && dx < -50) cekmece(false); }
      x0 = null;
    }, { passive: true });
  })();

  // ---------- Ana ekran ----------
  function yaklasanlar(n) {
    var bug = Y.bugun();
    return tumOlaylar().filter(function (o) { return o.d >= bug; }).slice(0, n);
  }
  function tumOlaylar() {
    // Kademeye özel satırlar (ŞÖK ortaokulda Ekim-Şubat-Haziran, lisede Kasım-Nisan; ilkokulda yok)
    var kt = Y.kademeTur(P);
    return Takvim.filter(function (o) { return !o.kademe || o.kademe === kt || (o.kademe === 'ortaokul' && (kt === 'ozel' || kt === 'rehberlik')); }).concat(OZEL.map(function (o) { return { d: o.d, ad: o.ad, ozel: true, id: o.id }; }))
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  function kalanGun(d) {
    var a = new Date(d + 'T00:00:00'), b = new Date(Y.bugun() + 'T00:00:00');
    var g = Math.round((a - b) / 86400000);
    return g === 0 ? 'Bugün' : g === 1 ? 'Yarın' : g + ' gün sonra';
  }
  function olayLink(o) {
    if (!o.evrak) return '';
    var on = o.on ? '/' + encodeURIComponent(JSON.stringify(o.on)) : '';
    return '#/form/' + o.evrak + '/yeni' + on;
  }
  function selamla() {
    var s = new Date().getHours();
    return s < 6 ? 'İyi geceler' : s < 12 ? 'Günaydın' : s < 18 ? 'İyi günler' : 'İyi akşamlar';
  }
  function ogeHtml(o, bi) {
    var yakinda = !o.git;
    return (yakinda ? '<div class="kutu pasif">' : '<a class="kutu" href="' + o.git + '">') +
      '<span class="ik-kap">' + window.ikonSvg(o.ik || BOLUM_IK[bi]) + '</span>' +
      '<span class="kad">' + esc(o.ad) + '</span>' + (yakinda ? '<span class="rozet gri">Yakında</span></div>' : '</a>');
  }

  // Ana ekranın tepesi: okul yılı şeridi (Eylül-Haziran; geçen aylar soluk, bu ay beyaz, tatil ve sınav ayları noktalı)
  var YIL_AY = ['Eyl', 'Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz'];
  function yilSeridi(bugunYazi, ad) {
    var bug = Y.bugun(), d = new Date(), ayI = function (iso) { var m = +iso.slice(5, 7); return m >= 9 ? m - 9 : m <= 6 ? m + 3 : -1; };
    var buAy = (function () { var m = d.getMonth() + 1; return m >= 9 ? m - 9 : m <= 6 ? m + 3 : 9; })();
    var olay = tumOlaylar(), tatil = {}, sinav = {};
    olay.forEach(function (o) { var i = ayI(o.d); if (i < 0) return; if (/tatil|karne/i.test(o.ad)) tatil[i] = 1; if (/sınav/i.test(o.ad)) sinav[i] = 1; });
    var acilis = olay.filter(function (o) { return /okulların açılışı/i.test(o.ad); })[0], hafta = '';
    if (acilis && bug >= acilis.d) { var g = Math.floor((new Date(bug + 'T00:00:00') - new Date(acilis.d + 'T00:00:00')) / 6048e5) + 1; if (g > 0 && g < 45) hafta = g + '. hafta'; }
    var ust = [P.egitimYili, P.okul].filter(Boolean).join(' · ') || esc(bugunYazi);
    return '<section class="yil-serit"><div class="ys-ust"><span>' + esc(ust) + '</span><span>' + esc(hafta) + '</span></div>' +
      '<h2>' + selamla() + (ad ? ' ' + esc(ad) + ' Hocam' : '') + '</h2>' +
      '<a class="ys-aylar" href="#/takvim" aria-label="Okul takvimini aç">' + YIL_AY.map(function (a, i) {
        return '<i class="' + (i < buAy ? 'gecti' : i === buAy ? 'bu' : '') + (sinav[i] ? ' sinav' : tatil[i] ? ' tatil' : '') + '">' + a + '</i>';
      }).join('') + '</a>' +
      '<div class="ys-lej">' + (Object.keys(tatil).length ? '<span class="tatil">Tatil / karne</span>' : '') + (Object.keys(sinav).length ? '<span class="sinav">Sınav</span>' : '') + '</div></section>';
  }
  // Klasörlerim: en çok kullanılan dört bölüm, sekmeli klasör görünümünde
  function klasorlerHtml() {
    var bi = function (ad) { for (var i = 0; i < App.menu.length; i++) if (App.menu[i].ad === ad) return i; return 0; };
    var dilSay = Sablonlar.liste.filter(function (s) { return s.kat === 'Dilekçeler' && Y.sablonUygun(s, P); }).length;
    var dosya = '';
    try { var l = App.dosyaDurumu ? App.dosyaDurumu() : [], top = l.filter(function (o) { return o.d.d !== 'gerekmez'; }).length, hz = l.filter(function (o) { return o.d.d === 'hazir'; }).length; if (top) dosya = '%' + Math.round(hz * 100 / top); } catch (e) { }
    var K = [['planlar', 'PLANLAR', '#/bolum/' + bi('Planlar'), 'Yıllık ve günlük', 'Defter Doldur, DYK, BEP', ''],
      ['evraklar', 'EVRAKLAR', '#/bolum/' + bi('Evraklar'), 'Tutanak ve kulüp', 'Zümre, ŞÖK, veli, rehberlik', ''],
      ['dilekce', 'DİLEKÇELER', '#/grup/dilekce', 'İzin ve özlük', dilSay + ' dilekçe', ''],
      ['dosyam', 'DOSYAM', '#/dosya', 'Öğretmen dosyası', dosya ? dosya + ' hazır' : 'Kontrol listesi', '']];
    return '<div><div class="bolum">Klasörlerim</div><div class="klasorler">' + K.map(function (k) {
      return '<a class="klasor k-' + k[0] + '" href="' + k[2] + '"><span class="sekme">' + k[1] + '</span><b>' + k[3] + '</b><small>' + esc(k[4]) + '</small></a>';
    }).join('') + '</div></div>';
  }
  // Alttaki sekme çubuğu: Bugün, Evraklarım, Asistan, Dosyam. Formda, önizlemede ve asistanda gizlenir (orada kendi alt düğmeleri var)
  var ALT_SEKME = [['', 'ev', 'Bugün'], ['belgeler', 'klasor', 'Evraklarım'], ['asistan', 'sohbet', 'Asistan'], ['dosya', 'onay', 'Dosyam']];
  function altSekme(ekran) {
    var n = document.getElementById('altSekme');
    if (!n) { n = document.createElement('nav'); n.id = 'altSekme'; n.setAttribute('aria-label', 'Ana bölümler'); document.body.appendChild(n); }
    var goster = ['', 'belgeler', 'dosya', 'takvim', 'bolum', 'grup', 'siniflar', 'gunler'].indexOf(ekran) >= 0;
    document.body.classList.toggle('alt-sekmeli', goster);
    n.hidden = !goster;
    n.innerHTML = ALT_SEKME.map(function (x) { return '<a href="#/' + x[0] + '"' + (x[0] === ekran ? ' class="aktif" aria-current="page"' : '') + '>' + window.ikonSvg(x[1], 'ui') + '<span>' + x[2] + '</span></a>'; }).join('');
  }
  function anaEkran() {
    ust('Öğretmen Evrak');
    var bugunYazi = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    var ad = P.ogretmen ? P.ogretmen.split(' ')[0] : '';
    var html = yilSeridi(bugunYazi, ad) +
      '<a class="ara ara-link" href="#/asistan">' + window.ikonSvg('sohbet', 'ui') + '<span>Asistana sor: ne lazım?</span>' +
      '<span class="ara-gonder" aria-hidden="true">' + window.ikonSvg('geri', 'ui') + '</span></a>' +
      '<div id="araSonuc"></div><div id="anaIcerik" class="kademeli">';

    if (!profilTamam()) {
      html += '<a class="kart uyari" href="#/profil">' + window.ikonSvg('okul') + '<span><b>Okul bilgilerini bir kez gir</b>Okul, il, ilçe ve müdür adı tüm evraklara kendiliğinden yazılsın.</span></a>';
    }

    html += asistanHtml();
    html += klasorlerHtml();
    html += '<div class="bolum">Hızlı erişim</div><div class="hizli">' + [['#/defter', 'defter', 'Defter Doldur', 'r1'], (function () { var k = Sablonlar.yardimci.kademeTur(P); return k === 'okuloncesi' ? ['#/form/oo-aylik-plan/yeni', 'yillik', 'Aylık Plan', 'r0'] : k === 'ozel' ? ['#/form/bep-plan/yeni', 'yillik', 'BEP', 'r0'] : ['#/form/yillik-plan/yeni', 'yillik', 'Yıllık Plan', 'r0']; })(), ['#/form/' + (Sablonlar.yardimci.kademeTur(P) === 'okuloncesi' ? 'oo-gunluk-plan' : 'gunluk-plan') + '/yeni', 'gunluk', 'Günlük Plan', 'r2'], ['#/program', 'program', 'Ders Programım', 'r4']].map(function (x) {
      return '<a class="' + x[3] + '" href="' + x[0] + '"><span class="ik-kap">' + window.ikonSvg(x[1]) + '</span><b>' + x[2] + '</b></a>';
    }).join('') + '</div>';

    var y = yaklasanlar(3);
    if (y.length) {
      html += '<div><div class="bolum">Yaklaşanlar<a href="#/takvim">Tümü</a></div><div class="serit">';
      y.forEach(function (o) {
        var l = olayLink(o);
        html += '<a class="yaklasan" href="' + (l || '#/takvim') + '"><span class="rozet">' + kalanGun(o.d) + '</span><b>' + esc(o.ad) + '</b><small>' + Y.tarih(o.d) + (l ? ' · Hazırla' : '') + '</small></a>';
      });
      html += '</div></div>';
    }

    // Son kullanılan evraklar (kısayol)
    var son = [];
    BELGELER.forEach(function (b) { if (son.length < 4 && son.indexOf(b.sablon) < 0 && Sablonlar.bul(b.sablon)) son.push(b.sablon); });
    if (son.length) {
      html += '<div><div class="bolum">Son kullandıkların<a href="#/belgeler">Evraklarım</a></div><div class="cipler son-kul">' + son.map(function (id) {
        var sb = Sablonlar.bul(id); return '<a class="cip" href="#/form/' + id + '/yeni">' + esc(sb.ad.replace(/\s*\(.*?\)\s*/g, ' ').trim()) + '</a>';
      }).join('') + '</div></div>';
    }

    // Bölümler: her biri tek satır
    html += '<div><div class="bolum">Bölümler</div><div class="liste bolum-liste">' + App.menu.map(function (bol, bi) {
      var ktA = Y.kademeTur(P), ogeler = bol.ogeler.filter(function (o) { return o.git && (!o.kt || o.kt.indexOf(ktA) >= 0) && (!o.ktDegil || o.ktDegil.indexOf(ktA) < 0 || (o.ortaSinifAcar && ktA === 'ilkokul' && Y.ustSinifVar(P))); });
      return '<a class="satir r' + (bi % 5) + '" href="#/bolum/' + bi + '"><span class="ik-kap">' + window.ikonSvg(BOLUM_IK[bi] || 'klasor') + '</span><span class="ad">' + esc(bol.ad) +
        '<small>' + esc(ogeler.slice(0, 3).map(function (o) { return o.ad; }).join(', ')) + (ogeler.length > 3 ? ' ve ' + (ogeler.length - 3) + ' tane daha' : '') + '</small></span>' + CHEV + '</a>';
    }).join('') + '</div></div>';
    html += '</div>';

    $('#icerik').innerHTML = html;
  }

  // ---------- Evrak asistanı: tarihe ve kademeye göre şimdi hazırlanması gerekenler (internetsiz) ----------
  function gorevListesi() {
    var bugun = new Date(), ay = bugun.getMonth() + 1, y0 = ay >= 8 ? bugun.getFullYear() : bugun.getFullYear() - 1;
    var T = function (a, g) { return new Date(a >= 8 ? y0 : y0 + 1, a - 1, g); };
    var kt = Y.kademeTur(P), lise = kt === 'lise', ilk = kt === 'ilkokul' || kt === 'okuloncesi';
    var L = [
      { id: 'zumre', ad: 'Sene başı zümre toplantısı', on: { donem: 'Sene başı' }, b: T(9, 1), s: T(9, 15), n: 'Ders yılı başlamadan önce yapılır.' },
      kt === 'okuloncesi' ? { id: 'oo-aylik-plan', ad: 'Eylül aylık eğitim planı', b: T(9, 1), s: T(9, 30), n: 'Okul öncesinde yıllık plan yerine aylık plan ve günlük eğitim akışı hazırlanır.' }
        : { id: 'yillik-plan', ad: 'Yıllık planlar', b: T(9, 1), s: T(9, 30), n: 'Zümrede görüşülüp okul idaresine teslim edilir.' },
      { id: 'ogrenci-bilgi', ad: 'Öğrenci bilgi formları', b: T(9, 8), s: T(10, 15), n: 'Sınıf rehberliği kapsamında yıl başında doldurulur.' },
      { id: 'rehberlik-plan', ad: 'Sınıf rehberlik yıllık planı', b: T(9, 8), s: T(10, 15), n: 'Okul rehberlik programına göre hazırlanır.' },
      { id: 'kulup-toplanti', ad: 'Kulüp ilk toplantısı (temsilci ve yönetim kurulu seçimi)', b: T(9, 15), s: T(10, 15), n: 'Kulüp çalışmaları başlarken yapılır.' },
      { id: 'kulup-liste', ad: 'Kulüp öğrenci listesi', b: T(9, 15), s: T(10, 15), n: 'Üyeler ve yönetim kurulu belirlenince hazırlanır.' },
      { id: 'kulup-plan', ad: 'Kulüp yıllık çalışma planı (EK-7/b)', b: T(9, 1), s: T(9, 25), n: '1-25 Eylül arasında hazırlanıp sosyal etkinlikler kurulu onayına sunulur.' },
      { id: 'bep-plan', ad: 'BEP (kaynaştırma öğrencisi varsa)', b: T(9, 15), s: T(10, 31), n: 'BEP geliştirme birimince hazırlanır.' },
      { id: 'risk-haritasi', ad: 'Sınıf risk haritası', b: T(10, 1), s: T(11, 15), n: 'Okul rehberlik servisine teslim edilir.' },
      { id: 'veli-toplanti', ad: '1. dönem veli toplantısı tutanağı', on: { donem: '1. dönem' }, b: T(10, 1), s: T(11, 15), n: 'Dönem başında veli toplantısı yapılır.' },
      { id: 'dyk-plan', ad: 'DYK planı (kurs açılırsa)', b: T(10, 1), s: T(11, 15), n: 'Kurs başlamadan önce hazırlanır.' },
      { id: 'zumre', ad: '2. dönem başı zümre toplantısı', on: { donem: '2. dönem başı' }, b: T(2, 8), s: T(2, 15), n: 'İkinci dönemin ilk haftasında yapılır.' },
      { id: 'veli-toplanti', ad: '2. dönem veli toplantısı tutanağı', on: { donem: '2. dönem' }, b: T(2, 9), s: T(3, 15), n: 'İkinci dönem başında yapılır.' },
      { id: 'zumre', ad: 'Sene sonu zümre toplantısı', on: { donem: 'Sene sonu' }, b: T(6, 1), s: T(6, 30), n: 'Ders yılı sonunda yapılır.' },
      { id: 'rehberlik-rapor', ad: 'Sınıf rehberlik yıl sonu raporu', b: T(6, 1), s: T(6, 30), n: 'Rehberlik servisine teslim edilir.' },
      { id: 'kulup-rapor', ad: 'Kulüp yıl sonu faaliyet raporu', b: T(6, 1), s: T(6, 30), n: 'Yıl sonu etkinlik haftasıyla birlikte hazırlanır.' }
    ];
    if (!ilk) (lise ? [[11, 'Kasım', '1. dönem (Kasım)'], [4, 'Nisan', '2. dönem (Nisan)']] : [[10, 'Ekim', '1. dönem (Ekim)'], [2, 'Şubat', '2. dönem (Şubat)'], [6, 'Haziran', 'Ders yılı sonu (Haziran)']]).forEach(function (x) {
      L.push({ id: 'sok', ad: x[1] + ' şube öğretmenler kurulu', on: { donem: x[2] }, b: T(x[0], 1), s: new Date(T(x[0], 1).getFullYear(), x[0], 0), n: 'Eğitim Kurulları ve Zümreleri Yönergesi’ne göre bu ay toplanır.' });
    });
    var kulupAylikVar = BELGELER.some(function (x) { return x.sablon === 'kulup-aylik'; });
    // Aylık raporlar: ayın son haftası ile sonraki ayın ilk 5 günü
    [9, 10, 11, 12, 1, 2, 3, 4, 5, 6].forEach(function (a) {
      var son = new Date(T(a, 1).getFullYear(), a, 0), ad = ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', '', '', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][a];
      var b = new Date(son.getTime() - 6 * 864e5), s2 = new Date(son.getTime() + 5 * 864e5);
      // Aylık kulüp raporu zorunlu değil: yalnız daha önce hazırlamış (okulu istiyor) öğretmene hatırlatılır
      if (kulupAylikVar) L.push({ id: 'kulup-aylik', ad: ad + ' ayı kulüp çalışma raporu', on: { ay: ad }, b: b, s: s2, n: 'Okulun istiyorsa ay sonunda hazırla.' });
      L.push({ id: 'aylik-rapor', ad: ad + ' ayı Maarif raporu', on: { ay: ad }, b: b, s: s2, n: 'Ay içinde işlenen tema ve çıktılar MEB planından dolar.' });
    });
    (window.BELIRLI_GUNLER || []).forEach(function (g) {
      var d = new Date(g.d + 'T00:00:00');
      L.push({ id: 'belirli-gun', yakin: true, ad: g.ad, on: { gun: g.ad }, b: new Date(d.getTime() - 4 * 864e5), s: new Date((g.s || g.d) + 'T00:00:00'), n: g.kural + ' · program, plan veya rapor hazırla.' });
    });
    // Kademeye uymayan öneriler çıkarılır: DYK ilkokul ve okul öncesinde yok (ilkokulda İYEP var); okul öncesinde kulüp ve Maarif aylık raporu yok
    // İYEP 2026-2027 takvimi: 3. sınıfta program 21.12.2026'da, 2. sınıfta ÖBA 4-8 Ocak 2027'den sonra 08.02.2027'de başlar
    if (kt === 'ilkokul') {
      var iyDz = Y.siniflar(P).concat(P.rehberSinif ? [P.rehberSinif] : []).map(function (x) { var m = /^\s*(\d)/.exec(x); return m ? +m[1] : 0; }).filter(Boolean);
      var iy3 = !iyDz.length || iyDz.indexOf(3) >= 0, iy2 = !iyDz.length || iyDz.indexOf(2) >= 0;
      if (iy3) L.push({ id: 'iyep-veli-izin', ad: 'İYEP veli izin belgesi (3. sınıf, programa alınan öğrenci varsa)', b: T(12, 7), s: T(12, 20), n: 'Program başlamadan önce veliden alınır (Ek-1).' });
      if (iy3) L.push({ id: 'iyep-ders-plan', ad: 'İYEP planı (3. sınıf, programa alınan öğrenci varsa)', b: T(12, 7), s: T(12, 21), n: 'Program 21 Aralık’ta başlar.' });
      if (iy2) L.push({ id: 'iyep-veli-izin', ad: 'İYEP veli izin belgesi (2. sınıf, programa alınan öğrenci varsa)', b: T(1, 11), s: T(2, 6), n: 'ÖBA 4-8 Ocak’ta uygulanır; program başlamadan önce veliden alınır (Ek-1).' });
      if (iy2) L.push({ id: 'iyep-ders-plan', ad: 'İYEP planı (2. sınıf, programa alınan öğrenci varsa)', b: T(1, 11), s: T(2, 8), n: 'Program 8 Şubat’ta başlar.' });
    }
    // Okul öncesinde kulüp evrakı vardır (Sosyal Etkinlikler Yönetmeliği md. 17/2) ama yalnız profilde kulüp yazılıysa hatırlatılır
    var cikar = kt === 'okuloncesi' ? (P.kulup ? /^(dyk-plan|kulup-aylik|aylik-rapor|iyep)/ : /^(dyk-plan|kulup|aylik-rapor|iyep)/) : kt === 'ilkokul' ? /^dyk-plan$/ : kt === 'lise' ? /^iyep/ : kt === 'ozel' ? /^yillik-plan$/ : null;
    return L.filter(function (g) { return Sablonlar.bul(g.id) && !(cikar && cikar.test(g.id)); });
  }
  function gorevYapildi(g) {
    return BELGELER.some(function (b) {
      if (b.sablon !== g.id || new Date(b.olusma || 0) < new Date(g.b.getTime() - 20 * 864e5)) return false;
      return !g.on || Object.keys(g.on).every(function (k) { return !b.degerler || b.degerler[k] == null || b.degerler[k] === g.on[k]; });
    });
  }
  function asistanHtml() {
    var bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    var L = gorevListesi(), simdi = L.filter(function (g) { return g.b.getTime() - (g.yakin ? 0 : 10) * 864e5 <= bugun && bugun <= g.s; });
    var sonra = L.filter(function (g) { return g.b > bugun; }).sort(function (a, b) { return a.b - b.b; }).slice(0, 2);
    var bekleyen = simdi.filter(function (g) { return !gorevYapildi(g); });
    if (simdi.length && !bekleyen.length) return '';
    var goster = simdi.length ? bekleyen : sonra;
    if (!goster.length) return '';
    var ayAd = function (d) { return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); };
    var kalan = simdi.filter(function (g) { return !gorevYapildi(g); }).length;
    return '<div class="asistan"><div class="bolum">' + window.ikonSvg('ampul', 'ui') + (simdi.length ? 'Şimdi hazırlaman gerekenler' + (kalan ? ' <span class="rozet">' + kalan + '</span>' : '') : 'Sıradaki evraklar') + '</div><div class="liste">' +
      goster.map(function (g) {
        var ok = gorevYapildi(g), s = Sablonlar.bul(g.id);
        var href = '#/form/' + g.id + '/yeni' + (g.on ? '/' + encodeURIComponent(JSON.stringify(g.on)) : '');
        return '<a class="satir' + (ok ? ' tamam' : '') + '" href="' + href + '">' + ikon(s.kat) + '<span class="ad">' + esc(g.ad) +
          '<small>' + (simdi.length ? (ok ? 'Hazırlandı · ' : 'Son: ' + ayAd(g.s) + ' · ') : ayAd(g.b) + ' itibarıyla · ') + esc(g.n) + '</small></span>' +
          (ok ? '<span class="rozet yesil">✓</span>' : CHEV) + '</a>';
      }).join('') + '</div></div>';
  }
  function arNorm(x) {
    return String(x || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, function (c) { return { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c]; });
  }

  // ---------- Asistana sor: soru-cevapla evrak hazırlama ----------
  var SH = null;
  // Açılışta yalnızca en çok kullanılanlar; gerisi "Tümünü göster" ile açılır
  var SH_HIZLI = ['yillik-plan', 'gunluk-plan', 'p:#/defter', 'zumre', 'sok', 'veli-toplanti', 'belirli-gun', 'kulup-plan'];
  var SH_SORU_OZEL = {
    'ogretmen-dosyasi.durumGoster': 'İçindekilerde her evrakın var/eksik durumu da yazsın mı?', 'ogretmen-dosyasi.baslik': 'Kapakta hangi başlık yazsın?',
    'zumre.donem': 'Hangi zümre toplantısı?', 'zumre.idareci': 'Toplantıya hangi idareci katılıyor?', 'sok.baskan': 'Kurula kim başkanlık ediyor?', 'sok.donem': 'Hangi dönemin kurulu?', 'veli-toplanti.donem': 'Hangi dönemin veli toplantısı?',
    'veli-gorusme.yakinlik': 'Görüştüğün kişinin öğrenciye yakınlığı ne?', 'veli-gorusme.sekil': 'Görüşme nasıl yapıldı?', 'veli-gorusme.talep': 'Görüşmeyi kim talep etti?', 'veli-gorusme.konu': 'Görüşmenin konusu ne?',
    'ogrenci-gorusme.talep': 'Görüşmeyi kim talep etti?', 'ogrenci-gorusme.konu': 'Görüşmenin konusu ne?', 'ogrenci-gorusme.yonlendirme': 'Öğrenci rehberlik servisine yönlendirildi mi?',
    'kulup-toplanti.tur': 'Hangi kulüp toplantısı?', 'kulup-aylik.ay': 'Hangi ayın raporu?', 'aylik-rapor.ay': 'Hangi ayın raporu?',
    'sosyal-etkinlik.tur': 'Plan mı, rapor mu?', 'sosyal-etkinlik.alan': 'Etkinlik hangi alanda?', 'iyep-ders-plan.kapsam': 'Hangi temalar plana girsin?', 'iyep-ders-plan.ayrinti': 'Planın içeriği nasıl olsun?',
    'iyep-plan.sonuc': 'Öğrencinin durumu ne?', 'bep-plan.yerlesim': 'Öğrencinin eğitim ortamı ne?', 'bep-plan.ogrenci': 'BEP hangi öğrenci için? Listeden seç ya da adını yaz.', 'iyep-ders-plan.gunler': 'İYEP hangi gün ve saatlerde yapılacak?', 'egzersiz-plan.gunSaat': 'Egzersiz hangi gün ve saatlerde yapılacak?', 'bep-plan.tani': 'RAM raporundaki eğitsel tanı ne?', 'zep-plan.alan': 'Öğrencinin yetenek alanı ne?',
    'egzersiz-plan.alan': 'Hangi egzersiz alanı?', 'egzersiz-plan.brans': 'Hangi dal veya çalışma?', 'belirli-gun.tur': 'Hangi belge lazım?', 'aday-etkinlik.tur': 'Hangi etkinlik türü?',
    'proje-asistani.tur': 'Hangi proje türü?', 'gezi-izin.adet': 'Bir sayfada kaç izin belgesi olsun?', 'yillik-plan.kaynak': 'Plan MEB çerçeve planından mı gelsin, kendi temalarından mı?', 'yillik-plan.ayrinti': 'Tabloda neler gösterilsin?'
  };
  var SH_ESANLAM = { 'yazili-sinav': 'yazili sorulari sinav kagidi yazili kagidi cevap anahtari konu soru dagilim tablosu', 'karne-gorusu': 'karne gorusu ogretmen gorusu karne cumleleri', 'oturma-plani': 'oturma plani oturma duzeni sira duzeni', 'nobet-raporu': 'nobet raporu nobet defteri nobetci ogretmen', 'toplum-hizmeti': 'toplum hizmeti cizelgesi', 'gezi-plani': 'gezi plani okul disi ogrenme', 'oo-aylik-plan': 'okul oncesi aylik plan anaokulu', 'oo-gunluk-plan': 'okul oncesi gunluk plan gunluk akis anaokulu', 'oo-beceri-raporu': 'gelisim raporu beceri edinim raporu okul oncesi karne gorusu', 'riba-rapor': 'riba rehberlik ihtiyaci belirleme anketi', 'okul-rehberlik-programi': 'okul rehberlik programi yillik rehberlik', 'okul-risk-haritasi': 'okul risk haritasi', 'koordinator-ziyaret': 'koordinator isletme ziyaret raporu koordinatorluk beceri egitimi staj', 'd-tayin': 'tayin yer degistirme atama dilekcesi', 'birlesik-gunluk': 'birlestirilmis sinif gunluk plan', 'staj-devam': 'staj devam cizelgesi isletme beceri egitimi devam', 'deney-foyu': 'deney foyu deney raporu', 'lab-talimat': 'laboratuvar talimati laboratuvar kurallari', 'destek-odasi': 'destek egitim odasi cizelgesi', 'ezber-takip': 'ezber takip cizelgesi sure ezberi', 'cami-uygulama': 'cami uygulamasi takip formu', 'aday-kapak': 'aday dosyasi kapagi aday ogretmen dosya kapak', 'toren-programi': 'okuma bayrami mevlid nebi bilisim haftasi program', 'deger-yillik': 'degerler egitimi yillik plani deger plani', 'deger-aylik': 'degerler egitimi aylik rapor ayin degeri raporu', 'deger-donem': 'degerler egitimi donem sonu yil sonu raporu', 'deger-kurul': 'degerler egitimi yurutme kurulu toplanti tutanagi', 'deger-veli': 'degerler egitimi veli mektubu ayin degeri veli', 'deger-etkinlik': 'degerler egitimi etkinlik plani anket on test son test', 'surec-olcek': 'surec degerlendirme olcegi dereceli puanlama anahtari rubrik degerlendirme olcek', 'kaba-degerlendirme': 'kaba degerlendirme bep', 'mufettis': 'mufettis teftis denetim kontrol listesi', 'd-ucretsiz': 'ucretsiz izin aylıksiz izin dogum sonrasi', 'kulup-aylik': 'aylik kulup calisma raporu tutanagi', 'kulup-rapor': 'kulup yil sonu raporu', 'kulup-liste': 'kulup ogrenci listesi uyeler yonetim kurulu', 'kulup-plan': 'kulup yillik plan', 'kulup-toplanti': 'kulup toplanti tutanagi',
    'veli-katilim': 'veli imza listesi katilim', 'risk-haritasi': 'risk haritasi',  'nobet-cizelgesi': 'nobet cizelgesi', 'egzersiz-plan': 'egzersiz spor', 'sosyal-etkinlik': 'sosyal etkinlik',
    'aday-gozlem': 'aday ogretmen ders gozlem', 'd-mazeret': 'mazeret izni dilekce gelemeyecegim izin almak', 'iyep-veli-izin': 'iyep veli izin belgesi yetistirme programi veli onayi', 'bep-plan': 'bep kaynastirma ogrencisi plani bireysellestirilmis', 'ogrenci-bilgi': 'ogrenci bilgi formu tanima fisi', 'd-saatlik': 'saatlik izin dilekce', 'd-rapor': 'saglik raporu', 'd-gezi': 'gezi dilekcesi', 'gezi-izin': 'gezi veli izin', 'yillik-plan': 'yillik plan cerceve plan', 'zumre': 'zumre tutanak toplanti', 'sok': 'sok sube ogretmenler kurulu', 'gunluk-plan': 'gunluk ders plani gunluk plan', 'belirli-gun': 'belirli gun hafta kutlama anma program', 'veli-toplanti': 'veli toplantisi', 'iyep-ders-plan': 'iyep plan', 'dyk-plan': 'dyk kurs plani destekleme' };
  var SH_SORU = { _dk: 'Hangi kademede ders veriyorsunuz?', ders: 'Hangi ders?', sinif: 'Kaçıncı sınıf?', donem: 'Hangi toplantı / dönem için?', tur: 'Hangisi gerekiyor?', gun: 'Hangi gün veya hafta için?', ay: 'Hangi ay için?', kulup: 'Hangi kulüp?' };
  function shNorm(x) { return arNorm(x).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function shEslesen(yazi, liste) {
    var n = shNorm(yazi); if (!n) return [];
    var duz = duzListe(liste), tam = duz.filter(function (o) { return shNorm(o) === n; });
    if (tam.length) return tam;
    if (/^\d{1,2}$/.test(n)) {
      var sn = duz.filter(function (o) { return sinifNo(o) === +n; });
      var gen = sn.filter(function (o) { return /sınıf/.test(o); });
      return gen.length ? gen : sn;
    }
    var k = n.split(' ').map(function (w) { return w.length > 4 ? w.slice(0, -1) : w; });
    var es = duz.filter(function (o) { var on = shNorm(o); return k.every(function (w) { return on.indexOf(w) >= 0; }); });
    // "Edebiyat" → "Türk Dili ve Edebiyatı" (seçmeli/uzun türevleri yerine temel ders)
    var temel = es.filter(function (m) { return es.every(function (o) { return shNorm(o).indexOf(shNorm(m)) >= 0; }); });
    return temel.length === 1 ? temel : es;
  }
  // Evraklar dışındaki sayfalar (menüden) ve kullanıcıların yazabileceği eş anlamlı ifadeler
  var SH_SAYFA_ES = {
    '#/dosya': 'ogretmen dosyasi dosya hazirla ders dosyasi evrak dosyasi eksik evrak kontrol listesi dosyam butun evraklar',
    '#/etkinlik': 'gunun etkinlikleri gunluk etkinlik etkinlik oner sinif etkinligi ilkokul etkinlik bugun ne yapsam ders etkinligi etkinlik fikri',
    '#/defter': 'defter doldur defteri doldur ders defteri e okul defter eokul defter defter yaz deftere ne yazayim defter konusu haftalik defter sinif defteri kazanim yaz konu yaz',
    '#/program': 'ders programi programim haftalik program ders saatleri ders cizelgesi',
    '#/takvim': 'ajanda takvim akademik takvim calisma takvimi tatil karne not hatirlatma hatirlatici',
    '#/ekders': 'ek ders hesapla ekders ucret maas ek ders ucreti hesaplama',
    '#/siniflar': 'siniflar sinif listesi ogrenci listesi ogrenciler sube',
    '#/cizelge/kontrol': 'ogrenci kontrol odev kontrol defter kontrol materyal kontrol kontrol cizelgesi',
    '#/cizelge/puan': 'deneme quiz sozlu not sozlu takip puan cizelgesi',
    '#/cizelge/dil': 'yazili konusma dinleme ortalama dil becerileri ingilizce not',
    '#/gorev': 'performans proje odevi performans gorevi proje takip teslim tarihi proje konusu performans notu proje puani odev takip',
    '#/gelisim': 'gelisim raporu ogrenci gelisim raporu unite sonu e okul gelisim eokul gelisim rapor gorus cumlesi',
    '#/rastgele': 'rastgele ogrenci sec kura cek sans',
    '#/sinav': 'sinav analizi yazili analizi soru analizi madde analizi sonuc analizi',
    '#/gunler': 'belirli gun ve haftalar onemli gunler kutlama anma',
    '#/belgeler': 'belgelerim kaydettiklerim hazirladiklarim gecmis belgeler',
    '#/profil': 'profil okul bilgileri ayarlar mudur bilgisi'
  };
  function shSayfalar() {
    var out = [], gor = {};
    (App.menu || []).forEach(function (bol) {
      bol.ogeler.forEach(function (o) {
        if (!o.git || /^#\/form\//.test(o.git) || gor[o.git]) return;
        var ktS = Y.kademeTur(P); if ((o.kt && o.kt.indexOf(ktS) < 0) || (o.ktDegil && o.ktDegil.indexOf(ktS) >= 0 && !(o.ortaSinifAcar && ktS === 'ilkokul' && Y.ustSinifVar(P)))) return;
        gor[o.git] = 1; out.push({ id: 'p:' + o.git, ad: o.ad, git: o.git, ana: SH_SAYFA_ES[o.git] || '', k: (o.alt || '') + ' ' + bol.ad });
      });
    });
    [['#/belgeler', 'Evraklarım'], ['#/profil', 'Profil ve okul bilgileri']].forEach(function (x) { if (!gor[x[0]]) out.push({ id: 'p:' + x[0], ad: x[1], git: x[0], k: SH_SAYFA_ES[x[0]] || '' }); });
    return out;
  }
  function shHedefler() {
    var bg = Sablonlar.bul('belirli-gun');
    var gunler = bg ? (window.BELIRLI_GUNLER || []).map(function (g) { return { id: 'g:' + g.ad, ad: g.ad, s: bg, on: { gun: g.ad }, k: 'belirli gun hafta ' + (g.kural || ''), gun: 1 }; }) : [];
    var kt = Y.kademeTur(P);
    return Sablonlar.liste.filter(function (s) { return Y.sablonUygun(s, P); }).map(function (s) { return { id: 's:' + s.id, ad: s.ad, s: s, k: (SH_ESANLAM[s.id] || '') + ' ' + s.kat + ' ' + (s.acik || ''), ana: ((SH_ESANLAM[s.id] || '') + (s.soz ? ' ' + shNorm(s.soz.join(' ')) : '')).trim() }; }).concat(shSayfalar()).concat(gunler);
  }
  function shHedefBul(id) {
    if (id === SH_EVRAKLAR) { var bi = 0; (App.menu || []).some(function (b, i) { if (b.ad === 'Evraklar') { bi = i; return true; } }); return { id: SH_EVRAKLAR, ad: 'Evraklar’a git', git: '#/bolum/' + bi }; }
    return shHedefler().filter(function (h) { return h.id === id || h.id === 's:' + id; })[0];
  }
  // Bulunamayan istekte tek cevap: "Bunu bulamadım" + Evraklar düğmesi + yalnız gerçekten yakın evraklar
  var SH_EVRAKLAR = 'p:evraklar';
  function shBulamadim(yazi, tur, yakin) {
    shSen(yazi); shBulunamadi(yazi, tur);
    SH.sec = [SH_EVRAKLAR].concat(yakin || []);
    shBot((yakin && yakin.length ? 'Yakın olanlar aşağıda.' : ''), 'Bunu bulamadım. Evraklar bölümünden bakabilirsin.');
  }
  // Yazım hatası toleransı: en fazla 1 harf farkı
  function shYakin(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, f = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++f > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return f + (a.length - i) + (b.length - j) <= 1;
  }
  // Kelime eşleşme puanı: tam 3, kök (ek atılmış) 2, yazım hatası 1
  function shKelimePuan(t, kelimeler) {
    var en = 0, kok = t.length > 4 ? t.slice(0, Math.max(4, t.length - 2)) : t;
    kelimeler.forEach(function (w) {
      var p = w === t ? 3 : (w.indexOf(kok) === 0 || (w.length >= 4 && t.indexOf(w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w) === 0)) ? 2
        : (t.length >= 5 && w.length >= 4 && (shYakin(t, w) || shYakin(kok, w.slice(0, kok.length)))) ? 1 : 0;
      if (p > en) en = p;
    });
    return en;
  }
  var SH_DOLGU = ['bir', 'bana', 'lazim', 'lazım', 'istiyorum', 've', 'icin', 'hazirla', 'olustur', 'yap', 'yapmak', 'yapmam', 'gerek', 'gerekiyor', 'nasil', 'nerede', 'nereden', 'ac', 'bul', 'benim', 'bu', 'su', 'de', 'da', 'mi', 'mu', 'lutfen', 'ile', 'ait', 'olan', 'ne', 'yazayim', 'acmak', 'goster'];
  // Tanıdığımız ama uygulamada olmayan evraklar: "yok" deyip en yakınını öneririz (yanlış evrakı açmayız)
  var SH_YOK = [
    [/ozgecmis|\bcv\b/, 'Öğretmen özgeçmiş formu', ['ogretmen-dosyasi', 'd-hizmet']],
    [/veli (iletisim|telefon)|(iletisim|telefon) listesi/, 'Veli iletişim listesi', ['veli-katilim', 'ogrenci-bilgi']],
    [/kopya|olay (tutanag|rapor)/, 'Kopya / olay tutanağı', ['d-serbest', 'ogrenci-gorusme']],
    [/tuzu/, 'Kulüp tüzüğü', ['kulup-liste', 'kulup-plan']],
    [/kulup nobet/, 'Kulüp nöbet çizelgesi', ['kulup-liste', 'nobet-cizelgesi']],
    [/(ogrenci|davranis) gozlem|gozlem kayd/, 'Öğrenci gözlem formu', ['ogrenci-bilgi', 'ogrenci-gorusme']],
    [/\boz ?degerlendirme|akran degerlendirme/, 'Öz ve akran değerlendirme formu', ['surec-olcek']],
    [/fiziksel uygunluk|vucut kitle/, 'Fiziksel uygunluk karnesi', ['egzersiz-plan', 'surec-olcek']],
    [/uyum (hafta|program|etkinlik)|oryantasyon/, 'Uyum haftası programı', ['belirli-gun', 'toren-programi']],
    [/optik/, 'Optik okuma', ['yazili-sinav', 'p:#/sinav']]
  ];
  function shYokBul(yazi) { var t = shNorm(yazi); for (var i = 0; i < SH_YOK.length; i++) if (SH_YOK[i][0].test(t)) return SH_YOK[i]; return null; }
  // Başka kademenin evrakı istendiyse (ör. ilkokulda "deney föyü"): ilgisiz bir sayfa açmak yerine "senin kademende yok" denir
  function shEvrakUyum(t, s) {
    var ad = shNorm(s.ad.replace(/\(([^)]*)\)/g, ' ')), par = (s.ad.match(/\(([^)]*)\)/) || [])[1];
    var anahtar = [ad]; if (par) anahtar.push(shNorm(par));
    var w = t.split(' ').filter(function (x) { return x.length > 1 && SH_DOLGU.indexOf(x) < 0; }), en = 0;
    anahtar.forEach(function (a) {
      var k = a.split(' ').filter(function (x) { return x.length > 1 && SH_DOLGU.indexOf(x) < 0; }); if (!k.length) return;
      var n = k.filter(function (x) { return shKelimePuan(x, w) >= 2; }).length;
      var puan = n === k.length ? n * 2 : (k.length >= 3 && n >= 2 && n >= k.length - 1 ? n * 2 - 1 : n >= 3 ? n * 2 - 2 : 0);
      if (puan > en) en = puan;
    });
    return en;
  }
  // Kademeye kapalı olduğu belli konular: kelime eşleşmesine bırakılmaz (ör. ilkokulda sınav yapılmaz, okul öncesi başka kademe)
  var SH_KADEME_KAPALI = [
    [/\b(yazili|sinav)/, ['ilkokul', 'okuloncesi']],
    [/okul oncesi|anaokul|ana sinifi/, ['ilkokul', 'ortaokul', 'lise', 'ozel', 'rehberlik']]
  ];
  function shKademeDisi(yazi) {
    var t = shNorm(yazi), en = null, ep = 0, ktS = Y.kademeTur(P);
    // Okul öncesinde karne yerine beceri edinim raporu var: normal arama onu bulur
    if (ktS === 'okuloncesi' && /karne/.test(t)) return null;
    for (var ki = 0; ki < SH_KADEME_KAPALI.length; ki++) if (SH_KADEME_KAPALI[ki][0].test(t) && SH_KADEME_KAPALI[ki][1].indexOf(ktS) >= 0 && !(ki === 0 && ktS === 'ilkokul' && Y.ustSinifVar(P))) return { ad: '', kt: [] };
    Sablonlar.liste.forEach(function (s) { if (s.id === 'oo-gunluk-plan' || s.id === '_ozel') return; var pu = shEvrakUyum(t, s); if (pu > ep || (pu === ep && en && Y.sablonUygun(s, P) && !Y.sablonUygun(en, P))) { ep = pu; en = s; } });
    return en && ep >= 3 && !Y.sablonUygun(en, P) ? en : null;
  }
  // Bulunamayan istekler: neyin eksik olduğunu görmek için son 50 istek saklanır
  function shBulunamadi(yazi, tur) { try { var l = oku('oe_bulunamayan', []); l.push({ y: String(yazi).slice(0, 120), t: tur, z: Date.now() }); yaz('oe_bulunamayan', l.slice(-50)); } catch (e) { } }
  // Cümle anlaşılmadıysa: her kelimeye ayrı ayrı uyan başlıklar toplanır, en çok uyanlar önerilir
  // Genel kelimeler (plan, çizelge, form...) tek başına yakınlık sayılmaz
  var SH_GENEL = ['okul', 'ogrenci', 'ogretmen', 'sinif', 'veli', 'plan', 'plani', 'planı', 'cizelge', 'cizelgesi', 'form', 'formu', 'rapor', 'raporu', 'liste', 'listesi', 'tutanak', 'tutanagi', 'dilekce', 'dilekcesi', 'evrak', 'belge', 'belgesi', 'talimat', 'talimati', 'takip', 'yillik', 'aylik', 'gunluk', 'haftalik', 'kayit', 'defter', 'defteri', 'program', 'programi', 'devam'];
  function shYakinlar(yazi) {
    var say = {}, kel = {}, sira = [];
    var W = shNorm(yazi).split(' ').filter(function (w) { return w.length > 2 && SH_DOLGU.indexOf(w) < 0; });
    var ozel = W.filter(function (w) { return SH_GENEL.indexOf(w) < 0; });
    W.forEach(function (w) {
      shSablonAra(w, true).slice(0, 6).forEach(function (h, i) { if (!say[h.id]) { say[h.id] = 0; kel[h.id] = []; sira.push(h.id); } say[h.id] += 6 - i; kel[h.id].push(w); });
    });
    // Gerçekten yakın: genel olmayan kelimelerden en az biri ve (birden çok kelime varsa) en az iki kelime uymalı
    var gerek = Math.min(2, W.length);
    sira = sira.filter(function (id) { return kel[id].length >= gerek && kel[id].some(function (w) { return ozel.indexOf(w) >= 0; }); });
    return sira.sort(function (a, b) { return say[b] - say[a]; }).slice(0, 4);
  }
  function shSablonAra(yazi, hepsi) {
    // Gündelik cümlelerdeki açık niyetler (ör. "babam vefat etti" ölüm iznidir, Babalar Günü değil)
    if (!hepsi) {
      var ny = String(yazi || '').toLocaleLowerCase('tr-TR');
      var NIYET = [[/(vefat|öldü|ölüm|cenaze|rahmet|kaybett)/, 'd-olum'], [/(düğün|evlen|nikah|nikâh)/, 'd-evlilik'], [/(taşındım|taşınd|taşın|adresim|yeni ev|ev değiş)/, 'd-adres'],
        [/(eşim doğum|bebeğim|çocuğum oldu|baba oldum|babalık)/, 'd-babalik'], [/(rapor ald|doktor rapor|sağlık rapor|hastane rapor)/, 'd-rapor']];
      // "Ek ders ücreti" hesaplama sayfasıdır; düzeltme dilekçesi yalnız hata, eksik ya da dilekçe denince açılır
      if (/ek ?ders (ü|u)cret/.test(ny) && !/(düzelt|duzelt|hata|yanlış|yanlis|eksik|dilek|itiraz)/.test(ny)) {
        var eh = shHedefler().filter(function (h) { return h.id === 'p:#/ekders'; })[0];
        if (eh) return [eh];
      }
      // "Kimlik kartımı kaybettim" ölüm izni değil, kimlik kartı dilekçesidir
      if ((/kimli/.test(ny) || /(personel|kurum|memur) ?kart/.test(ny)) && !/(banka|kredi|okul kart|öğrenci kart)/.test(ny) && /(kayb|kayıp|kaybol|çalın|yıprand|yenile)/.test(ny)) {
        var kh = shHedefler().filter(function (h) { return h.id === 's:d-kimlik-karti'; })[0];
        if (kh) return [kh];
      }
      // "Kartımı, cüzdanımı kaybettim" bir eşyadır, yakın kaybı değil
      var esya = /(kart|cüzdan|telefon|anahtar|belge|şifre|parola|para)/.test(ny) && !/(vefat|öldü|ölüm|cenaze|rahmet)/.test(ny);
      for (var ni = 0; ni < NIYET.length; ni++) if (NIYET[ni][0].test(ny) && !(esya && NIYET[ni][1] === 'd-olum')) {
        var nh = shHedefler().filter(function (h) { return h.id === 's:' + NIYET[ni][1]; })[0];
        if (nh) return [nh];
      }
    }
    // "... günü / haftası" yazılıp kalan kelimeler bir belirli gün adına uyuyorsa (ör. "sağlık günü raporu") belirli gün dilekçeden önce gelir
    if (!hepsi) {
      var gw = shNorm(yazi).split(' '), gunMu = gw.indexOf('gunu') >= 0, haftaMu = gw.indexOf('haftasi') >= 0;
      if (gunMu || haftaMu) {
        var kal = gw.filter(function (w) { return w.length > 2 && SH_DOLGU.indexOf(w) < 0 && SH_GENEL.indexOf(w) < 0 && ['gunu', 'haftasi', 'program', 'programi', 'etkinlik', 'etkinligi'].indexOf(w) < 0; });
        var gh = kal.length ? shHedefler().filter(function (h) {
          if (!h.gun) return false; var ad = shNorm(h.ad).split(' ');
          if ((gunMu && ad.indexOf('gunu') < 0) || (haftaMu && ad.indexOf('haftasi') < 0 && !gunMu)) return false;
          return kal.every(function (w) { return shKelimePuan(w, ad) >= 2; });
        }) : [];
        if (gh.length) return gh.slice(0, 8);
      }
    }
    var DUZ = { klup: 'kulup', klub: 'kulub', kulub: 'kulup', kaynastirma: 'bep', bireysellestirilmis: 'bep', gelemeyecegim: 'mazeret', gelemicem: 'mazeret', gelemem: 'mazeret', gelemeyecem: 'mazeret', hastayim: 'saglik', yerli: 'tutum', mali: 'tutum', mallari: 'tutum', izni: 'izin', izinli: 'izin', teftis: 'mufettis', denetim: 'mufettis', rubrik: 'dereceli', tutanak: 'tutanak', ogretmenlergunu: 'ogretmenler' };
    var k = shNorm(yazi).split(' ').filter(function (w) { return w.length > 1 && SH_DOLGU.indexOf(w) < 0; }).map(function (w) { return DUZ[w] || w; });
    if (!k.length) return [];
    var tam = k.join(' ');
    var dz = function (x) { return shNorm(x).split(' ').map(function (w) { return DUZ[w] || w; }); };
    var puan = shHedefler().map(function (h) {
      var adK = dz(h.ad + ' ' + (h.ana || '')), tumK = adK.concat(dz(h.k)), yalinAd = dz(h.ad).filter(function (w) { return w.length > 2; });
      var p = 0, bulunan = 0, guclu = 0;
      k.forEach(function (t) { var a = shKelimePuan(t, adK), b = shKelimePuan(t, tumK); if (a || b) bulunan++; if (a >= 2 || b >= 2) guclu++; p += a * 2 + b; });
      if (!bulunan) return null;
      if (bulunan < k.length) p -= (k.length - bulunan) * 2;
      // Başlıkta sorguyla eşleşmeyen fazla kelimeler kısa ve tam başlığı öne çıkarır
      p -= 0.5 * yalinAd.filter(function (w) { return !k.some(function (t) { return shKelimePuan(t, [w]) >= 2; }); }).length;
      if (h.ana && shNorm(h.ana).indexOf(tam) === 0) p += 3;
      if (shNorm(h.ad).indexOf(tam) === 0) p += 6; else if (shNorm(h.ad + ' ' + h.k).indexOf(tam) >= 0) p += 4;
      return { h: h, p: p, guclu: guclu };
    }).filter(function (x) { return x && x.p > 0; }).sort(function (a, b) { return b.p - a.p; });
    if (!puan.length) return [];
    if (hepsi) return puan.filter(function (x) { return x.p >= puan[0].p - 8; }).slice(0, 15).map(function (x) { return x.h; });
    // Yalnız yazım hatası benzerliğiyle (ör. "bilirsin" ~ "bilim") ya da kelimelerin yarısından azı tutan eşleşme açılmaz: "Şunu mu demek istedin?" diye sorulur
    if (puan[0].guclu * 2 < k.length) return [];
    if (puan.length === 1 || puan[0].p >= puan[1].p + 4) return [puan[0].h];
    return puan.filter(function (x) { return x.p >= puan[0].p - 4; }).slice(0, 8).map(function (x) { return x.h; });
  }
  // Şablona göre sorulacak sorular: kademe → ders → sınıf → diğer seçimler
  function shSorular(s) {
    var q = [], dAl = s.alanlar.filter(function (a) { return a.k === 'ders'; })[0], sAl = s.alanlar.filter(function (a) { return a.k === 'sinif'; })[0];
    if (dAl) {
      var dl = dAl.tip === 'secim' ? null : dAl.dersListe ? dAl.dersListe(P) : App.dersGruplari(benimDerslerim());
      var dkVar = dAl.tip === 'secim' ? (dAl.serbest && dkUygun(typeof dAl.se === 'function' ? dAl.se(P, {}) : dAl.se)) : (!dAl.dersListe && dkUygun(dl));
      // Profili tanı: öğretmenin girdiği dersler varsa yalnızca onlar sorulur; kademe profilde varsa kademe sorulmaz.
      // "Başka bir ders…" profildeki kademenin tüm derslerini, "Başka kademeden seç…" kademe sorusunu açar.
      var tumListe = function (v) { return dAl.tip === 'secim' ? (typeof dAl.se === 'function' ? dAl.se(P, v) : dAl.se) : dl; };
      var benimUygun = function (v) { var t = duzListe(tumListe(v) || []), b = benimDerslerim(); return dkVar ? b.filter(function (d) { return t.indexOf(d) >= 0 || dAl.tip !== 'secim'; }) : b.filter(function (d) { return t.indexOf(d) >= 0; }); };
      var pk = profilKademe();
      if (dkVar) q.push({ k: '_dk', atla: function (v) { return v._mod !== 'kademe' && (benimUygun(v).length || pk); }, l: function () { return dkSecenekler(s).filter(function (k) { return k !== 'Derslerim'; }); } });
      q.push({ k: 'ders', serbest: true, l: function (v) {
        var b = benimUygun(v);
        if (v._mod === 'kademe') return dkVar ? dkDersleri(v._dk) : tumListe(v);
        if (v._mod === 'hepsi' || !b.length) {
          if (!dkVar) return tumListe(v);
          return pk ? dkDersleri(pk).concat([SH_BASKA_KADEME]) : dkDersleri(v._dk);
        }
        return b.length === 1 ? b : b.concat([SH_BASKA_DERS]);
      } });
    }
    if (sAl) q.push({ k: 'sinif', serbest: true, a: sAl, l: function (v) {
      if (s.sinifSerbest) { var vs = varsayilan(sAl, v), sl = sinifListesi(); return vs && sl.indexOf(vs) < 0 ? [vs].concat(sl) : sl; }
      if (dAl && dersliSinif(sAl)) {
        if (sAl.tip === 'secim') { var g = gecerliSiniflar(v.ders), li = sAl.se(P, v), lf = li.filter(function (o) { return g.indexOf(sinifNo(o)) >= 0; }); return lf.length ? lf : li; }
        return sinifSecenekleri(v.ders, s);
      }
      if (sAl.tip === 'secim') return typeof sAl.se === 'function' ? sAl.se(P, v) : sAl.se;
      return sinifListesi();
    } });
    // "sor" işaretli yazı alanları (ör. BEP'te öğrenci adı) en başta sorulur; kayıtlı öğrenciler seçenek olur
    s.alanlar.filter(function (a) { return a.sor && a.k !== 'ders' && a.k !== 'sinif' && a.tip !== 'secim'; }).reverse().forEach(function (a) {
      var soru = { k: a.k, serbest: true, hepSor: true, a: a, l: function (v) {
        if (a.k === 'ogrenci') return ogrGruplari((v || {}).sinif);
        return (a.oneri || []).concat(/boş geç|boş bırak/i.test(a.soru || '') || a.tip === 'metin' ? [SH_BOS] : []);
      } };
      // öğrenci, sınıf sorulduktan sonra sorulur ki o sınıfın öğrencileri çıksın
      var si = a.k === 'ogrenci' ? q.findIndex(function (x) { return x.k === 'sinif'; }) : -1;
      if (si >= 0) q.splice(si + 1, 0, soru); else q.unshift(soru);
    });
    s.alanlar.forEach(function (a) {
      if (a.tip !== 'secim' || a.k === 'ders' || a.k === 'sinif' || typeof a.goster === 'function' || a.sorma) return;
      q.push({ k: a.k, serbest: !!a.serbest, a: a, l: function (v) { return typeof a.se === 'function' ? a.se(P, v) : a.se; } });
    });
    return q;
  }
  function shDegerler() {
    var s = SH.sablon, v = { _dk: SH.cev._dk, _mod: SH.cev._mod };
    durum.sablon = s; durum.dersKademe = SH.cev._dk || (SH.cev._mod === 'hepsi' ? profilKademe() : null);
    s.alanlar.forEach(function (a) { v[a.k] = SH.cev[a.k] != null ? SH.cev[a.k] : varsayilan(a, v); });
    return v;
  }
  function shSoruMetni(q) {
    if (q.k === 'ogrenci' && SH.cev.sinif && !ogrGruplari(SH.cev.sinif).length) return SH.cev.sinif + ' için kayıtlı öğrenci listesi yok. Öğrencinin adını aşağıya yaz ya da Sınıflarım’dan listeyi ekle.';
    var oz = SH_SORU_OZEL[SH.sablon.id + '.' + q.k] || (q.a && q.a.soru); if (oz) return oz;
    if (SH_SORU[q.k] && q.k !== 'tur') return SH_SORU[q.k];
    if (q.a) return 'Hangi ' + q.a.l.replace(/\s*\(.*\)\s*$/, '').toLocaleLowerCase('tr-TR') + '?';
    return q.a ? q.a.l.replace(/\s*\(.*\)\s*$/, '') + '?' : 'Seçer misin?';
  }
  // Kart altındaki kaynak satırı
  function shKaynak(sb) {
    var id = sb.id, k = sb.kat;
    if (/^(yillik-plan|gunluk-plan|aylik-rapor|okul-temelli|dyk-plan)$/.test(id)) return 'Kaynak: MEB Türkiye Yüzyılı Maarif Modeli öğretim programları ve çerçeve planlar';
    if (/^(zumre|sok)$/.test(id)) return 'Kaynak: MEB Eğitim Kurulları ve Zümreleri Yönergesi';
    if (/^kulup|sosyal-etkinlik/.test(id)) return 'Kaynak: MEB Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği';
    if (/^iyep/.test(id)) return 'Kaynak: MEB İlkokullarda Yetiştirme Programı (İYEP)';
    if (/^(bep-plan|kaba-degerlendirme|zep-plan)$/.test(id)) return 'Kaynak: MEB Özel Eğitim Hizmetleri Yönetmeliği';
    if (k === 'Dilekçeler') return 'Kaynak: 657 sayılı Devlet Memurları Kanunu ve resmî yazışma kuralları';
    if (id === 'belirli-gun') return 'Kaynak: MEB 2026-2027 çalışma takvimi ve belirli gün ve haftalar';
    return '';
  }
  function shBot(m, t, k) { SH.log.push({ b: 1, m: m || '', t: t || '', k: k || '' }); }
  function shSen(m) { SH.log.push({ b: 0, m: m }); }
  var SH_BOS = 'Boş geç';
  function ihoMu(p) { return /imam hatip/.test(((p.kademe || '') + ' ' + (p.okul || '')).toLocaleLowerCase('tr-TR')); }
  var SH_BASKA_DERS = 'Başka bir ders…', SH_BASKA_KADEME = 'Başka kademeden seç…';
  function profilKademe() { return { 'İlkokul': 'İlkokul', 'Ortaokul': 'Ortaokul', 'Lise': 'Lise', 'Meslek Lisesi': 'Lise', 'İmam Hatip': 'İmam Hatip' }[P.kademe] || null; }
  function shSiradaki() {
    // Tek seçenekli soruları kendiliğinden geç
    while (SH.sablon && SH.i < SH.q.length) {
      var q = SH.q[SH.i];
      if (SH.cev[q.k] != null && SH.onceden && SH.onceden[q.k]) { SH.i++; continue; }
      if (q.atla && q.atla(shDegerler())) { SH.i++; continue; }
      var li = duzListe(q.l(shDegerler()));
      if (li.length > 1 || (q.serbest && !li.length) || q.hepSor) return q;
      if (li.length === 1) SH.cev[q.k] = li[0];
      SH.i++;
    }
    return null;
  }
  function shBaslat() {
    var ad = P.ogretmen ? P.ogretmen.split(' ')[0] : '';
    SH = { sablon: null, q: [], i: 0, cev: {}, log: [], gecmis: [], sec: null, daralt: null };
    shBot('Aşağıdan seçebilir ya da kendi cümlenle yazabilirsin: “yıllık plan”, “defteri doldur”, “zümre tutanağı”, “10 Kasım programı” gibi.', 'Merhaba' + (ad ? ' ' + ad : '') + ', ne lazım?');
  }
  function shKaydet() { SH.gecmis.push(JSON.stringify({ sablon: SH.sablon && SH.sablon.id, q: SH.i, cev: SH.cev, log: SH.log, sec: SH.sec, on: SH.onceden })); }
  function shGeriAl() {
    var g = SH.gecmis.pop(); if (!g) return;
    g = JSON.parse(g); SH.daralt = null; SH.sablon = g.sablon ? Sablonlar.bul(g.sablon) : null; SH.q = SH.sablon ? shSorular(SH.sablon) : []; SH.i = g.q; SH.cev = g.cev; SH.log = g.log; SH.sec = g.sec; SH.onceden = g.on;
  }
  function shHedefSec(h) {
    if (!h) return;
    if (!h.s) {
      if (h.id === SH_EVRAKLAR) { shSen('Evraklar'); shBot('Tamam, Evraklar bölümünü açıyorum.'); } else { shSen(h.ad); shBot('Tamam, ' + h.ad + ' sayfasını açıyorum.'); }
      SH.gidilecek = h.git; return;
    }
    var s = h.s;
    shSen(h.gun ? h.ad : s.ad);
    SH.sablon = s; SH.q = shSorular(s); SH.i = 0; SH.cev = Object.assign({}, h.on || {}); SH.onceden = h.on || null; SH.sec = null; SH.daralt = null; SH.tumu = false; SH.belgeId = null;
    if (h.gun) { SH.log[SH.log.length - 1].m = h.ad; }
    var q = shSiradaki();
    shBot(q ? 'Tamam, ' + (h.gun ? h.ad + ' için ' : '') + s.ad + ' hazırlayalım. Birkaç soru soracağım.' : 'Tamam, ' + s.ad + ' için gerekli bilgiler hazır.');
  }
  // Yazılan tarihi ISO biçimine çevirir: "bugün", "yarın", "19.10.2026", "19/10", "19 ekim"
  function tarihCoz(s) {
    var t = String(s || '').trim().toLocaleLowerCase('tr-TR'), b = new Date(Y.bugun() + 'T00:00:00'), iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    if (/^bugün/.test(t)) return iso(b);
    if (/^yarın/.test(t)) return iso(new Date(b.getTime() + 86400000));
    if (/^bu hafta/.test(t)) return iso(b);
    if (/^geçen hafta$|^geçtiğimiz hafta$/.test(t)) return iso(new Date(b.getTime() - 7 * 86400000));
    if (/^(gelecek hafta|haftaya|önümüzdeki hafta)$/.test(t)) return iso(new Date(b.getTime() + 7 * 86400000));
    if (/^dün/.test(t)) return iso(new Date(b.getTime() - 86400000));
    if (/^(evvelsi gün|önceki gün|dünden önceki)/.test(t)) return iso(new Date(b.getTime() - 2 * 86400000));
    var gc = /^(geçen|geçtiğimiz|önceki)\s*(hafta)?\s*(pazartesi|salı|sali|çarşamba|carsamba|perşembe|persembe|cumartesi|cuma|pazar)/.exec(t.replace(/\s+/g, ' '));
    if (gc) {
      var gadi = gc[3].replace('sali', 'salı').replace('carsamba', 'çarşamba').replace('persembe', 'perşembe');
      var gf = (b.getDay() - ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'].indexOf(gadi) + 7) % 7; if (gf === 0) gf = 7;
      return iso(new Date(b.getTime() - gf * 86400000));
    }
    var AY = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
    // Gün adı: "cuma", "haftaya pazartesi", "gelecek salı"
    var GUN = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
    var gm = /^(haftaya|gelecek hafta|önümüzdeki hafta|gelecek|önümüzdeki|bu)?\s*(pazartesi|salı|sali|çarşamba|carsamba|perşembe|persembe|cumartesi|cuma|pazar)(\s*(günü|gunu))?(\s*(den|dan|ten|tan|'den|'dan))?$/.exec(t.replace(/\s+/g, ' '));
    if (gm) {
      var ad = gm[2].replace('sali', 'salı').replace('carsamba', 'çarşamba').replace('persembe', 'perşembe'), hedef = GUN.indexOf(ad);
      var fark = (hedef - b.getDay() + 7) % 7;
      if (gm[1] && /hafta/.test(gm[1])) fark += fark === 0 ? 7 : (b.getDay() === 0 || hedef > b.getDay() ? 7 : 0);
      return iso(new Date(b.getTime() + fark * 86400000));
    }
    // "ayın 21'i", "21'i", "21'inde"
    var am = /^(?:ayın\s*)?(\d{1,2})\s*['’]?\s*(?:i|ı|u|ü|si|sı|su|sü|inde|ında|unda|ünde|sinde|sında|sunda|sünde)?$/.exec(t);
    if (am && (/^ayın/.test(t) || /['’]|[a-zçğıöşü]$/.test(t))) {
      var gg = +am[1], d0 = new Date(b.getFullYear(), b.getMonth(), gg);
      if (gg < 1 || d0.getMonth() !== b.getMonth()) return '';
      if (gg < b.getDate()) d0 = new Date(b.getFullYear(), b.getMonth() + 1, gg);
      return iso(d0);
    }
    var m = /^(\d{1,2})[.\/\-\s]+(\d{1,2}|[a-zçğıöşü]{3,})(?:[.\/\-\s]+(\d{2,4}))?$/.exec(t); if (!m) return '';
    var g = +m[1], a = /^\d+$/.test(m[2]) ? +m[2] : AY.findIndex(function (x) { return x.indexOf(m[2].slice(0, 3)) === 0; }) + 1, y = m[3] ? +m[3] : 0;
    if (!a || a > 12 || g < 1 || g > 31) return '';
    if (y && y < 100) y += 2000;
    if (!y) y = a >= 8 ? 2026 : 2027;
    if (new Date(y, a - 1, g).getDate() !== g) return '';
    return y + '-' + String(a).padStart(2, '0') + '-' + String(g).padStart(2, '0');
  }
  function shCevapla(q, deger, gosterim) {
    shSen(gosterim || deger);
    SH.daralt = null;
    // Ders listesini genişletme seçimleri: soruyu yeniden sorar
    if (q.k === 'ders' && (deger === SH_BASKA_DERS || deger === SH_BASKA_KADEME)) {
      SH.cev._mod = deger === SH_BASKA_DERS ? 'hepsi' : 'kademe';
      if (deger === SH_BASKA_KADEME) { for (var j = 0; j < SH.q.length; j++) if (SH.q[j].k === '_dk') { SH.i = j; break; } }
      return;
    }
    if (q.k === 'sinif' && typeof deger === 'string') deger = Y.sinifDuzelt(deger);
    if (q.a && q.a.tip !== 'tarih' && typeof deger === 'string' && /^\s*(boş geç|boş bırak|boş|geç|yok|bilmiyorum)\s*[.!]*\s*$/i.test(deger)) { if (varsayilan(q.a, shDegerler())) delete SH.cev[q.k]; else SH.cev[q.k] = ''; SH.i++; return; }
    if (q.a && q.a.tip === 'sayi' && typeof deger === 'string') { var sx = deger.match(/\d+/); if (sx) deger = sx[0]; }
    if (q.a && q.a.tip === 'tarih') {
      var tc = tarihCoz(deger);
      if (!tc && /^(bilmiyorum|bilmem|emin değilim|sonra|geç|boş|bos|yok)\b/i.test(String(deger).trim())) { SH.cev[q.k] = ''; SH.i++; return; }
      if (!tc) { shBot('Bu tarihi anlayamadım. “21.01.2027”, “yarın” ya da “cuma” gibi yazabilirsin. Bilmiyorsan “bilmiyorum” yaz, formda boş bırakırım.', shSoruMetni(q)); return; }
      deger = tc;
    }
    // Kayıtlı öğrenci seçilince sınıfı ve numarası da bilinir, sınıf ayrıca sorulmaz
    // Öğrenci seçimi öğretmenin seçtiği sınıfı değiştirmez: önce o sınıfta aranır, sınıf seçilmemişse öğrencinin sınıfı gelir
    if (q.k === 'ogrenci') Y.kayitliSiniflar().filter(function (x) { return !SH.cev.sinif || Y.sinifNorm(x.ad) === Y.sinifNorm(SH.cev.sinif); }).some(function (x) { var o = x.ogrenciler.filter(function (y) { return y.ad === deger; })[0]; if (!o) return false; SH.cev.sinif = SH.cev.sinif || x.ad; if (o.no) SH.cev.no = o.no; SH.onceden = Object.assign({}, SH.onceden || {}, { sinif: x.ad }); return true; });
    SH.cev[q.k] = deger;
    // Kademe değişince ders ve sınıf yeniden sorulur
    if (q.k === '_dk') { delete SH.cev.ders; delete SH.cev.sinif; }
    if (q.k === 'ders') delete SH.cev.sinif;
    SH.i++;
  }
  function shYaziGeldi(yazi) {
    yazi = String(yazi || '').trim(); if (!yazi) return;
    shKaydet();
    if (!SH.sablon) {
      var yok = shYokBul(yazi);
      if (yok) {
        shBulamadim(yazi, 'yok', yok[2].map(function (id) { return /^[sp]:/.test(id) ? id : 's:' + id; }).filter(function (id) { return shHedefBul(id); }));
        return;
      }
      var kd = shKademeDisi(yazi);
      if (kd) { shBulamadim(yazi, 'kademe', []); return; } // istenen evrak belli, başka kademenin; ilgisiz öneri gösterilmez
      var bul = shSablonAra(yazi);
      if (bul.length === 1) return shHedefSec(bul[0]);
      shSen(yazi);
      if (bul.length) { SH.sec = bul.map(function (h) { return h.id; }); shBot('Yazdığına uyan birkaç başlık var.', 'Şunlardan hangisi?'); }
      else shBulamadim(yazi, 'anlasilmadi', shYakinlar(yazi));
      return;
    }
    var q = shSiradaki(); if (!q) return;
    // Soru ortasında fikir değiştirme: "vazgeçtim, veli toplantısı lazım" yeni istek sayılır
    var vz = /^\s*(vazge[cç]|iptal|bo[sş] ?ver|ba[sş]ka bir|hay[ıi]r)/i.test(yazi), yeniIstek = yazi.replace(/^\s*(vazge[cç]ti[mk]|vazge[cç]|iptal|bo[sş] ?ver|hay[ıi]r)[\s,.!]*/i, '');
    var yb = !vz && /(lazım|lazim|istiyorum)[\s.!]*$/i.test(yazi) ? shSablonAra(yazi) : [];
    if (vz || (yb.length === 1 && yb[0].id !== 's:' + SH.sablon.id)) {
      var gec = SH.gecmis; shBaslat(); SH.gecmis = gec; SH.gosterilen = 1;
      if (yeniIstek.trim()) { SH.gecis = true; return shYaziGeldi(yeniIstek); }
      shBot('Tamam, bu evrakı bıraktım. Ne lazım?', 'Vazgeçtin');
      return;
    }
    var li = q.l(shDegerler()), es = shEslesen(yazi, li);
    if (es.length === 1) return shCevapla(q, es[0], yazi === es[0] ? null : yazi + ' → ' + es[0]);
    if (es.length > 1) { shSen(yazi); SH.daralt = es; shBot('', 'Hangisini kastettin?'); return; }
    if (q.serbest && !(q.k === 'ders' && /^\d+$/.test(yazi))) return shCevapla(q, yazi);
    shSen(yazi); shBot('Aşağıdaki seçeneklerden birini seçer misin?', 'Anlayamadım');
  }
  function shSecenekHtml(liste, oneri) {
    var cip = function (o) { var on = oneri && o === oneri; return '<button type="button" class="cip' + (on ? ' onerilen' : '') + '" data-sh="' + esc(o) + '">' + esc(o) + (on ? '<em>önerilen</em>' : '') + '</button>'; };
    return liste.map(function (o) {
      if (o && o.g) return '<div class="sh-grup">' + esc(o.g) + '</div><div class="cipler">' + o.l.map(cip).join('') + '</div>';
      return '';
    }).join('') + (liste.some(function (o) { return !(o && o.g); }) ? '<div class="cipler">' + liste.filter(function (o) { return !(o && o.g); }).map(cip).join('') + '</div>' : '');
  }
  // Merkezdeki ışık formu yeni bilgi gelince çok hafif tepki verir
  function shKaydir(yumusak) {
    var msj = document.querySelectorAll('.sh-msj.bot:not(.bekle):not(.sh-yaziyor)'), son = msj[msj.length - 1];
    var alt = document.body.scrollHeight - window.innerHeight, hedef = alt;
    if (son) { var sahne = $('.sh-sahne'), ust = sahne ? sahne.getBoundingClientRect().bottom : 0; hedef = Math.min(alt, Math.max(0, window.scrollY + son.getBoundingClientRect().top - ust - 8)); }
    window.scrollTo({ top: hedef, behavior: yumusak ? 'smooth' : 'auto' });
  }
  function shTepki() { if (window.AsistanForm) AsistanForm.tepki(); }
  // Asistan yazıyor efekti: yeni bot mesajları üç nokta animasyonundan sonra sırayla görünür
  function shYaziyorOynat() {
    var bekl = Array.prototype.slice.call(document.querySelectorAll('.sh-msj.bekle')), yz = $('.sh-yaziyor'), ic = $('.sh-icerik');
    SH.gosterilen = SH.log.length;
    var hizli = window.__shHizli || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!bekl.length || hizli) { bekl.forEach(function (e) { e.classList.remove('bekle'); }); setTimeout(function () { shKaydir(false); }, 30); return; }
    if (ic) ic.classList.add('gizli');
    var kaydir = function () { shKaydir(true); };
    var adim = function () {
      if (!document.body.contains(yz)) return;
      var e = bekl.shift();
      if (!e) { yz.hidden = true; if (ic) ic.classList.remove('gizli'); kaydir(); return; }
      // İlk yanıttan önce 2 sn düşünür (form belirginleşir), ardışık mesajlar kısa aralıkla gelir
      var onceki = e.previousElementSibling, kullanici = onceki && onceki.classList.contains('sen');
      var bekle = ilk ? (kullanici ? 2000 : 700) : 450; ilk = false;
      if (bekle >= 2000 && window.AsistanForm) AsistanForm.dusun(2000);
      setTimeout(function () { if (!document.body.contains(e)) return; e.classList.remove('bekle'); kaydir(); setTimeout(adim, 120); }, bekle);
    };
    var ilk = true;
    adim();
  }
  // Asistandaki yarım iş uygulama kapanınca da kaybolmaz (2 gün saklanır)
  function shSakla() {
    if (!SH) return;
    try { yaz('oe_asistan', { sablon: SH.sablon && SH.sablon.id, q: SH.i, cev: SH.cev, log: SH.log, sec: SH.sec, on: SH.onceden, dosya: SH.dosya || false, yerine: SH.dosyaYerine || null, belgeId: SH.belgeId || null, zaman: Date.now() }); } catch (e) { }
  }
  function shGeriGetir() {
    var g = oku('oe_asistan', null);
    shBaslat();
    if (!g || !g.log || !g.log.length || Date.now() - (g.zaman || 0) > 2 * 86400000) return;
    SH.sablon = g.sablon ? Sablonlar.bul(g.sablon) : null; SH.q = SH.sablon ? shSorular(SH.sablon) : []; SH.i = g.q || 0; SH.cev = g.cev || {}; SH.log = g.log; SH.sec = g.sec; SH.onceden = g.on; SH.dosya = g.dosya; SH.dosyaYerine = g.yerine || null; SH.belgeId = g.belgeId; SH.gosterilen = g.log.length;
  }
  function sohbetEkrani() {
    if (!SH) shGeriGetir();
    // Öğretmen Dosyası'ndan gelindiyse asistan doğrudan o evrakla başlar
    if (window.__shHedef) { var hd = window.__shHedef, hb = shHedefBul(hd.id); window.__shHedef = null; shBaslat(); SH.dosya = hd.dosya || false; SH.dosyaYerine = hd.yerine || null; SH.gosterilen = 1; if (hb) shHedefSec(Object.assign({}, hb, hd.on ? { on: hd.on } : {})); }
    if (window.__shSoru) { var ilkSoru = window.__shSoru; window.__shSoru = null; shBaslat(); SH.gosterilen = 1; shYaziGeldi(ilkSoru); }
    ust('Asistana sor', true, '<button class="ust-arac" id="shYeni" aria-label="Baştan başla">' + window.ikonSvg('arti', 'ui') + '<span>Yeni</span></button>');
    var q = SH.sablon ? shSiradaki() : null, sec = '', bitti = SH.sablon && !q;
    if (bitti && !SH.bittiYazildi) {
      var v = shDegerler(), ozet = SH.q.filter(function (x) { return SH.cev[x.k] != null && x.k !== '_dk'; }).map(function (x) { var c = SH.cev[x.k]; return /^\d{4}-\d{2}-\d{2}$/.test(c) ? Y.tarih(c) : c; }).filter(function (c) { return c !== ''; }).join(', ');
      SH.eksik = SH.sablon.alanlar.filter(function (a) { return !(typeof a.goster === 'function' && !a.goster(v)) && ['yazi', 'metin', 'tarih', 'sayi', 'saat', 'sinif'].indexOf(a.tip) >= 0 && (v[a.k] == null || v[a.k] === '') && !(a.tip === 'tarih' && otoTarih(a)) || (typeof a.goster === 'function' && a.goster(v)); }).map(function (a) { return a.l.replace(/\s*\(.*\)\s*$/, ''); });
      // Bu ders ve sınıf için MEB planı/öğretim programı yoksa açıkça söyle
      var planYok = (SH.sablon.planli || SH.sablon.id === 'yillik-plan') && v.ders && v.sinif && App.planAnahtar && !App.planAnahtar(v.ders, v.sinif);
      var fu = formUyarilari(SH.sablon, v).filter(function (x) { return !x.plan; }).map(function (x) { return x.m; }).join(' ');
      shBot((ozet ? ozet + '. ' : '') + (fu ? 'Dikkat: ' + fu + ' ' : '') + (planYok ? 'Dikkat: MEB bu ders ve sınıf için yıllık plan ya da öğretim programı yayımlamadı, bu yüzden haftalık konular kendiliğinden gelmez. Formda temaları ve konuları senin yazman gerekiyor. ' : 'Okul bilgilerin ve seçtiklerinle dolduruldu. ') +
        (SH.eksik.length ? 'Formda senin yazman gerekenler: ' + SH.eksik.slice(0, 5).join(', ') + (SH.eksik.length > 5 ? ' vb.' : '') + '.' : 'Önizleyip indirebilir ya da önce formda kontrol edebilirsin.'),
        SH.sablon.ad + ' hazır', shKaynak(SH.sablon));
      SH.bittiYazildi = true;
    }
    if (!SH.sablon) {
      var sbCip = function (h) { return '<button type="button" class="cip' + (h.s ? '' : ' sayfa') + '" data-sb="' + esc(h.id) + '">' + esc(h.ad) + '</button>'; };
      if (SH.tumu) {
        var katlar = [], H = shHedefler();
        Sablonlar.liste.forEach(function (s) { if (katlar.indexOf(s.kat) < 0) katlar.push(s.kat); });
        sec = katlar.map(function (k) { return '<div class="sh-grup">' + esc(k) + '</div><div class="cipler">' + H.filter(function (h) { return h.s && h.s.kat === k; }).map(sbCip).join('') + '</div>'; }).join('') +
          '<div class="sh-grup">Diğer sayfalar</div><div class="cipler">' + H.filter(function (h) { return !h.s; }).map(sbCip).join('') + '</div>';
      } else {
        sec = '<div class="cipler">' + (SH.sec || SH_HIZLI).map(function (id) { var h = shHedefBul(id); return h ? sbCip(h) : ''; }).join('') + '</div>' +
          '<button type="button" class="kucuk sh-tumu" id="shTumu">Tümünü göster</button>';
      }
    } else if (q) {
      var soru = shSoruMetni(q);
      if (SH.log[SH.log.length - 1].t !== soru && !SH.daralt) { shBot(SH.gecis ? 'Tamam, ' + SH.sablon.ad + ' hazırlıyoruz.' : '', soru); SH.gecis = false; }
      var li = SH.daralt || q.l(shDegerler());
      var vars = q.a ? varsayilan(q.a, shDegerler()) : '';
      sec = shSecenekHtml(li, vars);
      sec += '<div class="sh-alt">' +
        (SH.i > 0 && q.k !== 'ders' && q.k !== '_dk' && q.k !== 'sinif' ? '<button type="button" class="kucuk" id="shGec">Gerisini sen doldur</button>' : '') +
        (typeof SH.dosya === 'string' && App.dosyaSiradaki ? '<button type="button" class="kucuk" id="shDosyaGec">Şimdilik geç</button>' : '') + '</div>';
    } else {
      var bOn = '<button class="' + (SH.eksik && SH.eksik.length ? 'ikincil' : 'birincil') + '" id="shOnizle">' + window.ikonSvg('indir', 'ui') + 'Önizle ve indir</button>',
        bFo = '<button class="' + (SH.eksik && SH.eksik.length ? 'birincil' : 'ikincil') + '" id="shForm">' + window.ikonSvg('duzenle', 'ui') + (SH.eksik && SH.eksik.length ? 'Formu aç, eksikleri yaz' : 'Formda düzenle') + '</button>';
      // Öğretmen Dosyası'ndan gelindiyse indirme yok: evrak kaydedilir, kontrol listesinde işaretlenir
      // Sıradaki eksik varsa ekleyince doğrudan ona geçilir; "listeye dön" ayrı düğme
      if (SH.dosya) {
        var sonraVar = typeof SH.dosya === 'string' && App.dosyaSiradakiVar && App.dosyaSiradakiVar(SH.dosya);
        bOn = '<button class="' + (SH.eksik && SH.eksik.length ? 'ikincil' : 'birincil') + '" id="shDosya">' + window.ikonSvg('onay', 'ui') + (sonraVar ? 'Dosyaya ekle, sıradakine geç' : 'Dosyaya ekle') + '</button>' +
          (sonraVar ? '<button class="ikincil" id="shDosyaDon">' + window.ikonSvg('onay', 'ui') + 'Dosyaya ekle, listeye dön</button>' : '');
      }
      sec = '<div class="sh-son">' + (SH.eksik && SH.eksik.length ? bFo + bOn : bOn + bFo) +
        '<button class="ikincil sh-yeni-sohbet" id="shYeniSohbet">' + window.ikonSvg('arti', 'ui') + 'Yeni sohbet başlat</button></div>';
    }
    var gor = SH.gosterilen || 0;
    var log = SH.log.map(function (m, i) { return '<div class="sh-msj ' + (m.b ? 'bot' : 'sen') + (i >= gor ? ' yeni' + (m.b ? ' bekle' : '') : '') + '">' + (m.b ? '<div class="sh-km">' + (m.t ? '<b>' + esc(m.t) + '</b>' : '') + (m.m ? '<p' + (m.t ? '' : ' class="yalniz"') + '>' + esc(m.m) + '</p>' : '') + (m.k ? '<small>' + esc(m.k) + '</small>' : '') + '</div>' : '<span>' + esc(m.m) + '</span>') + '</div>'; }).join('');
    $('#icerik').innerHTML = '<div class="sohbet"><div class="sh-sahne"><canvas class="sh-form" id="shForm2" aria-hidden="true"></canvas></div><div class="sh-log">' + log + '<div class="sh-msj bot sh-yaziyor" hidden><div class="sh-km"><i></i><i></i><i></i></div></div></div><div class="sh-icerik"><div class="sh-secenek">' + sec + '</div>' +
      (SH.gecmis.length ? '<button type="button" class="kucuk sh-geri" id="shGeri">↶ Son cevabı geri al</button>' : '') + '</div></div>' +
      (bitti ? '' : '<form class="sh-yaz" id="shYaz"><input id="shGiris" autocomplete="off" placeholder="' + (SH.sablon ? 'Cevabını yaz ya da yukarıdan seç' : 'Ne lazım? Yaz…') + '"><button class="birincil" aria-label="Gönder">' + window.ikonSvg('geri', 'ui') + '</button></form>');
    if (window.AsistanForm && $('#shForm2')) AsistanForm.bagla($('#shForm2'));
    shYaziyorOynat();
    if (SH.gidilecek) { var hedef = SH.gidilecek; SH.gidilecek = null; setTimeout(function () { if (location.hash === '#/asistan') git(hedef); }, window.__shHizli ? 50 : 1300); }
    var yenile = function () { sohbetEkrani(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-sb]'), function (b) { b.onclick = function () { shKaydet(); shHedefSec(shHedefBul(b.getAttribute('data-sb'))); yenile(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sh]'), function (b) { b.onclick = function () { shKaydet(); shCevapla(q, b.getAttribute('data-sh')); yenile(); }; });
    if ($('#shTumu')) $('#shTumu').onclick = function () { SH.tumu = true; yenile(); };
    if ($('#shGec')) $('#shGec').onclick = function () { shKaydet(); shSen('Gerisini sen doldur'); SH.i = SH.q.length; yenile(); };
    if ($('#shGeri')) $('#shGeri').onclick = function () { shGeriAl(); SH.bittiYazildi = false; yenile(); };
    $('#shYeni').onclick = function () { shBaslat(); yenile(); };
    // "Yeniden hazırla"da dosyadaki eski belge çıkar, yenisi girer (eskisi Evraklarım'da kalır)
    var dosyayaEkle = function (sonraki) {
      var dk = SH.dosya, yr = SH.dosyaYerine; hazirla(); kaydet();
      if (typeof dk === 'string' && App.dosyaEkle && durum.belgeId) { if (yr && yr !== durum.belgeId) App.dosyaEkle(dk, yr, false); App.dosyaEkle(dk, durum.belgeId); }
      shBaslat(); bildir(yr ? 'Dosyadaki eski belgenin yerine eklendi' : 'Dosyaya eklendi');
      if (sonraki && App.dosyaSiradaki) App.dosyaSiradaki(dk); else git('#/dosya');
    };
    if ($('#shDosya')) $('#shDosya').onclick = function () { dosyayaEkle(!!$('#shDosyaDon')); };
    if ($('#shDosyaDon')) $('#shDosyaDon').onclick = function () { dosyayaEkle(false); };
    if ($('#shDosyaGec')) $('#shDosyaGec').onclick = function () { var dk = SH.dosya; shBaslat(); App.dosyaSiradaki(dk, true); };
    if ($('#shYeniSohbet')) $('#shYeniSohbet').onclick = function () { shBaslat(); sohbetEkrani(); window.scrollTo(0, 0); };
    if ($('#shGiris')) $('#shGiris').addEventListener('input', function () { if (!this._t) { shTepki(); this._t = setTimeout(function () { var g = $('#shGiris'); if (g) g._t = null; }, 1500); } });
    if ($('#shYaz')) $('#shYaz').onsubmit = function (e) { e.preventDefault(); var t = $('#shGiris').value; shYaziGeldi(t); yenile(); if ($('#shGiris')) $('#shGiris').focus(); return false; };
    var hazirla = function () {
      var v = shDegerler(); delete v._dk;
      durum.sablon = SH.sablon; durum.degerler = v; durum.belgeId = null; durum.kirli = {}; durum.dersKademe = SH.cev._dk || null;
      Object.keys(SH.cev).forEach(function (k) { durum.kirli[k] = true; });
      return v;
    };
    shSakla();
    if ($('#shOnizle')) $('#shOnizle').onclick = function () {
      var s = SH.sablon; hazirla();
      // Aynı sohbetten ikinci önizleme yeni kayıt açmaz, ilk kaydı günceller
      var bitir = function () { hazirla(); if (SH.belgeId && BELGELER.some(function (b) { return b.id === SH.belgeId; })) durum.belgeId = SH.belgeId; kaydet(); SH.belgeId = durum.belgeId; shSakla(); git('#/onizle'); };
      if (s.planli && App.planAnahtar) planlariYukle(s, durum.degerler, bitir); else bitir();
    };
    if ($('#shForm')) $('#shForm').onclick = function () { hazirla(); durum.devam = true; git('#/form/' + SH.sablon.id + '/yeni'); };
  }

  // Belirli gün ve haftalar: aylara göre liste, her biri için evrak
  function gunlerEkrani() {
    ust('Belirli Gün ve Haftalar', true);
    var b = Y.bugun(), AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], son = '', h = '<p class="acik">Gün veya haftaya dokun: kutlama/anma programı, etkinlik planı ya da etkinlik raporu hazır gelir.</p>';
    (window.BELIRLI_GUNLER || []).forEach(function (g) {
      var ay = AY[+g.d.slice(5, 7) - 1];
      if (ay !== son) { h += (son ? '</div>' : '') + '<div class="bolum">' + ay + '</div><div class="liste">'; son = ay; }
      var gecti = (g.s || g.d) < b;
      h += '<a class="satir' + (gecti ? ' tamam' : '') + '" href="#/form/belirli-gun/yeni/' + encodeURIComponent(JSON.stringify({ gun: g.ad })) + '">' + window.ikonSvg(g.t === 'bayram' ? 'bayrak' : g.t === 'anma' ? 'kalp' : 'takvim') +
        '<span class="ad">' + esc(g.ad) + '<small>' + esc(g.kural) + '</small></span>' + CHEV + '</a>';
    });
    $('#icerik').innerHTML = '<div class="kademeli">' + h + (son ? '</div>' : '') + '</div>';
  }

  function bolumEkrani(i) {
    var bol = App.menu[i]; if (!bol) return git('#/');
    ust(bol.ad, true);
    var kt = Y.kademeTur(P);
    $('#icerik').innerHTML = '<div class="liste kademeli r' + (i % 5) + '">' + bol.ogeler.filter(function (o) { return (!o.kt || o.kt.indexOf(kt) >= 0) && (!o.ktDegil || o.ktDegil.indexOf(kt) < 0 || (o.ortaSinifAcar && kt === 'ilkokul' && Y.ustSinifVar(P))); }).map(function (o) {
      var ic = '<span class="ik-kap">' + window.ikonSvg(o.ik || BOLUM_IK[i]) + '</span><span class="ad">' + esc(o.ad) + (o.alt ? '<small>' + esc(o.alt) + '</small>' : '') + '</span>';
      return o.git ? '<a class="satir" href="' + o.git + '">' + ic + CHEV + '</a>' : '<div class="satir pasif">' + ic + '<span class="rozet gri">Yakında</span></div>';
    }).join('') + '</div>';
  }

  // ---------- Form ----------
  // Belgelerde girilen bazı bilgiler (kulüp adı, kulüp öğrencileri vb.) bir sonraki belge için hatırlanır
  var HATIRA = okuT('oe_hatira', {});
  function hamVarsayilan(alan, v) {
    var d = alan.v;
    if (typeof d === 'function') d = d(aktifP(v), v);
    if (alan.tip === 'maddeler') return (d || []).map(function (m) { return { b: m.b, m: m.m }; });
    return d == null ? '' : d;
  }
  // Hatırlanan değer, hatırlandığı andaki hazır değer (ör. profildeki şube öğretmenleri) değişmediyse kullanılır;
  // profil değiştiyse yeni hazır değer gelir
  function hatiraKaynak(d) { return typeof d === 'string' ? d : JSON.stringify(d); }
  function varsayilan(alan, v) {
    var h = alan.hatirla && HATIRA[alan.hatirla];
    if (h != null && h !== '') {
      var k = HATIRA[alan.hatirla + '__kaynak'];
      if (k == null) return h;
      var d = hamVarsayilan(alan, v); if (hatiraKaynak(d) === k) return h; return d;
    }
    return hamVarsayilan(alan, v);
  }

  // Alanın hazır metni, bağlı olduğu seçimlerin (dönem, sınıf, kurul başkanı...) başka bir birleşimine mi ait?
  function baskaSecim(s, a, v, uygun) {
    var haller = [v];
    (a.bagli || []).forEach(function (k) {
      var c = s.alanlar.filter(function (x) { return x.k === k && (x.tip === 'secim' || x.tip === 'sinif'); })[0]; if (!c) return;
      var l = [];
      okulListesi().forEach(function (o, n) {
        var d = Object.assign({}, v, { _okul: n }), p = aktifP(d);
        l = l.concat(c.tip === 'sinif' ? [p.rehberSinif].concat(String(o.siniflar || p.siniflar || '').split(/[,;\n]/)).map(function (x) { return String(x || '').trim(); }) : (typeof c.se === 'function' ? c.se(p, d) : c.se) || []);
      });
      l = l.filter(function (x, n) { return x && x !== v[k] && l.indexOf(x) === n; });
      if (haller.length * (l.length + 1) > 600) return;
      haller = haller.concat.apply(haller, l.map(function (o) { return haller.map(function (h) { var d = Object.assign({}, h); d[k] = o; return d; }); }));
    });
    return haller.slice(1).some(uygun);
  }
  // Kayıtlı belgede hangi alanlar elle yazılmış? Yeni kayıtlarda belgeyle birlikte saklanır.
  // Eski kayıtlarda: hazır metinle (seçili ya da başka bir dönem, sınıf, tür seçeneğininkiyle) aynı olan alan elle yazılmamıştır.
  // Hazır metin başka bir seçeneğe aitse "eski" listesine girer, belge açılınca seçili döneme ve sınıfa göre yenilenir.
  function kirliBul(s, b) {
    if (b.kirli) return { kirli: JSON.parse(JSON.stringify(b.kirli)), eski: [] };
    var v = b.degerler, kirli = {}, eski = [];
    var esit = function (a, d) { try { return JSON.stringify(varsayilan(a, d)) === JSON.stringify(v[a.k]); } catch (e) { return false; } };
    s.alanlar.forEach(function (a) {
      if (esit(a, v)) return;
      var baska = typeof a.v === 'function' && a.tip !== 'secim' && a.tip !== 'sinif' && baskaSecim(s, a, v, function (d) { return esit(a, d); });
      if (baska) eski.push(a); else kirli[a.k] = true;
    });
    return { kirli: kirli, eski: eski };
  }

  function formEkrani(id, belgeId, onJson) {
    var s = Sablonlar.bul(id), taslakVar = false;
    if (!s) return git('#/');
    var kayit = belgeId && belgeId !== 'yeni' ? BELGELER.filter(function (b) { return b.id === belgeId; })[0] : null;

    // Aynı formdan önizlemeye gidip geri gelindiyse değerleri koru
    if (!(durum.sablon === s && durum.belgeId === (kayit ? kayit.id : null) && durum.degerler && durum.devam)) {
      durum.sablon = s; durum.belgeId = kayit ? kayit.id : null; durum.kirli = {}; durum.dersKademe = null;
      var v = {};
      if (kayit) {
        v = JSON.parse(JSON.stringify(kayit.degerler));
        var kb = kirliBul(s, kayit); durum.kirli = kb.kirli;
        kb.eski.forEach(function (a) { v[a.k] = varsayilan(a, v); });
        if (kb.eski.length) bildir('İçerik seçimlerine göre yenilendi');
      } else {
        var on = {};
        try { on = onJson ? JSON.parse(onJson) : {}; } catch (e) { on = {}; }
        s.alanlar.forEach(function (a) { v[a.k] = on[a.k] != null ? on[a.k] : varsayilan(a, v); });
      }
      // Yarım kalan taslak varsa geri getir (yeni form ya da kayıttan sonra değiştirilmiş form)
      var tsl = onJson ? null : taslakAl(s.id, kayit ? kayit.id : null);
      if (tsl && (!kayit || tsl.zaman > new Date(kayit.guncel).getTime())) { v = tsl.degerler; durum.kirli = tsl.kirli || {}; taslakVar = true; }
      durum.degerler = v;
    }
    durum.devam = false;
    var v2 = durum.degerler, ilk = JSON.stringify(v2);

    ust(s.ad, true);
    var tp = s.id === 'yillik-plan' && (!belgeId || belgeId === 'yeni') && App.yillikEksikleri ? App.yillikEksikleri() : null;
    var html = (s.acik ? '<p class="acik">' + esc(s.acik) + '</p>' : '') + profilCipi() +
      (s.id === 'gunluk-plan' && (!belgeId || belgeId === 'yeni') ? '<a class="bilgi-cip" href="#/gunluk-toplu">' + window.ikonSvg('kitap', 'ui') + '<span><b>Birden çok haftayı indir</b>Haftaları işaretle, tek Word ya da her hafta ayrı Word</span>' + CHEV + '</a>' : '') +
      (tp && tp.toplam > 0 ? '<a class="bilgi-cip" href="#/tum-planlar">' + window.ikonSvg('kitap', 'ui') + '<span><b>Bütün yıllık planlarım</b>Ders ve sınıf seç, tek Word ya da PDF al</span>' + CHEV + '</a>' : '') +
      '<div id="formIlerleme" class="form-ilerleme" aria-live="polite"></div>' +
      '<div id="formUyari"></div><form id="form" onsubmit="return false" class="kademeli">';
    s.alanlar.forEach(function (a) { html += alanHtml(a, v2[a.k]); });
    html += '</form>' + (s.id === '_ozel' ? '' : '<details id="canliOnizleme" class="canli-onizleme"><summary>' + window.ikonSvg('goz', 'ui') + '<span><b>Canlı önizleme</b>Yazdıkça belgenin son hâli burada görünür</span></summary><div class="canli-kap"></div></details>') +
      '<div class="altbar"><button class="ikincil" id="kaydetBtn">' + window.ikonSvg('kaydet', 'ui') + 'Kaydet</button>' +
      '<button class="birincil" id="onizleBtn">' + window.ikonSvg('indir', 'ui') + 'Önizle ve İndir</button></div>';
    $('#icerik').innerHTML = html;

    s.alanlar.forEach(function (a) { alanBagla(a); }); subeBagla();
    serbestBagla($('#form'));
    dkBagla();
    kosulluGuncelle();
    sinifUyarla();
    planiYukle();
    var os = $('#okulSec');
    // Görevlendirme okulundaki sınıf seçilince evrak o okulun bilgileriyle hazırlanır
    var sf = $('#f_sinif');
    if (os && sf) {
      var okulaGore = function () {
        var n = Y.sinifNorm(sf.value), i = 0;
        okulListesi().forEach(function (o, j) { if (j && (o.siniflar || '').split(/[,;\n]/).some(function (x) { return x.trim() && Y.sinifNorm(x) === n; })) i = j; });
        if (i && String(i) !== os.value) { os.value = String(i); os.onchange(); }
        else if (!i && os.value !== '0' && okulListesi().some(function (o) { return Y.siniflar(P).some(function (x) { return Y.sinifNorm(x) === n; }); })) { os.value = '0'; os.onchange(); }
      };
      sf.addEventListener('change', okulaGore); sf.addEventListener('input', okulaGore);
      setTimeout(okulaGore, 0);
    }
    if (os) os.onchange = function () {
      durum.degerler._okul = +os.value;
      var ap = aktifP(durum.degerler);
      $('#okulOzet').textContent = ap.ilce + ' / ' + ap.il + ' · Müdür: ' + ap.mudur + ' · ' + P.ogretmen;
      // okul bilgisine bağlı, elle değiştirilmemiş alanları yenile
      s.alanlar.forEach(function (a) {
        if (typeof a.v !== 'function' || durum.kirli[a.k]) return;
        durum.degerler[a.k] = varsayilan(a, durum.degerler);
        if (a.tip === 'maddeler') maddeCiz(a); else { var el = $('#f_' + a.k); if (el) el.value = durum.degerler[a.k]; }
      });
    };
    // Her değişiklikte taslak saklanır
    var tz = null, sakla = function () { if (durum.sablon !== s) return; if (JSON.stringify(durum.degerler) !== ilk) taslakKaydet(); clearTimeout(tz); tz = setTimeout(function () { if (durum.sablon === s) { uyariCiz(s); formAdim(s); canliCiz(s); } }, 350); };
    uyariCiz(s);
    // Otomatik dolan alanlar "Hazır geldi" etiketi taşır; kişi o alanı değiştirince etiket kalkar
    s.alanlar.forEach(function (a) {
      var el = document.querySelector('#form .alan[data-k="' + a.k + '"]'), dg = v2[a.k];
      if (el && typeof a.v === 'function' && !durum.kirli[a.k] && dg != null && String(dg).trim() && !Array.isArray(dg)) el.classList.add('hazir-geldi');
    });
    $('#form').addEventListener('input', function (e) { var al = e.target.closest && e.target.closest('.alan'); if (al) al.classList.remove('hazir-geldi'); });
    formAdim(s);
    var co = $('#canliOnizleme'); if (co) co.addEventListener('toggle', function () { canliCiz(s); });
    $('#form').addEventListener('input', sakla); $('#form').addEventListener('change', sakla); $('#form').addEventListener('click', sakla);
    if (taslakVar) {
      var tb = document.createElement('div'); tb.className = 'bilgi-cip taslak-cip';
      tb.innerHTML = window.ikonSvg('kaydet', 'ui') + '<span>Yarım kalan yazdıkların geri getirildi.</span><a href="javascript:void 0" id="taslakSifirla">Baştan başla</a>';
      $('#form').parentNode.insertBefore(tb, $('#form'));
      $('#taslakSifirla').onclick = function () { taslakSil(s.id); durum.sablon = null; formEkrani(id, belgeId, onJson); };
    }
    // Kaydedilen yeni formun adresi belgeye bağlanır: önizlemeden "Düzenle" ya da geri tuşuyla dönünce yazılanlar kalır,
    // ikinci önizleme yeni bir belge kaydı açmaz
    var adresBagla = function () { var h = '#/form/' + s.id + '/' + durum.belgeId; if (durum.belgeId && location.hash !== h) history.replaceState(null, '', h); };
    $('#kaydetBtn').onclick = function () { if (!kaydet()) return; adresBagla(); bildir('Evraklarım’a kaydedildi'); };
    $('#onizleBtn').onclick = function () {
      var ac = function () { if (!kaydet()) return; adresBagla(); git('#/onizle'); };
      if (durum.planBekle > 0) { durum.planSonra = ac; bildir('MEB planı yükleniyor…'); return; }
      ac();
    };
    otoBoyut();
  }

  // Formun tepesindeki ilerleme çubuğu: görünen her soru bir adım, dolanlar renkli. Bir adıma dokununca o soruya gider
  function doluMu(v) { return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== ''; }
  function formAdim(s) {
    var k = $('#formIlerleme'); if (!k || durum.sablon !== s) return;
    var al = Array.prototype.filter.call(document.querySelectorAll('#form > .alan'), function (el) { return !el.hidden && el.offsetParent !== null; });
    if (al.length < 2) { k.innerHTML = ''; return; }
    var u = document.getElementById('ust'); if (u) k.style.top = u.offsetHeight + 'px';
    // İsteğe bağlı alanlar (ekler, "varsa" diye sorulanlar, boşsa bugünün tarihi yazılanlar) boş kalsa da tamam sayılır
    var bos = {}; try { bosAlanlar(s, durum.degerler || {}).forEach(function (b) { bos[b.k] = 1; }); } catch (e) { }
    var dolu = 0, parca = al.map(function (el) {
      var kk = el.getAttribute('data-k'), d = doluMu((durum.degerler || {})[kk]) || !bos[kk]; if (d) dolu++;
      return '<i class="' + (d ? 'dolu' : '') + '" data-git="' + esc(el.getAttribute('data-k')) + '"></i>';
    }).join('');
    k.innerHTML = '<div class="fi-yazi"><b>' + dolu + ' / ' + al.length + '</b> soru dolu' + (dolu === al.length ? ' · belge hazır' : '') + '</div><div class="fi-cubuk">' + parca + '</div>';
    k.onclick = function (e) {
      var g = e.target.getAttribute && e.target.getAttribute('data-git'); if (!g) return;
      var el = document.querySelector('#form .alan[data-k="' + g + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }
  // Canlı önizleme: açıksa yazdıkça belgenin küçültülmüş hâli çizilir. MEB planı yüklenen evraklarda Önizle düğmesi kullanılır
  function canliCiz(s) {
    var d = $('#canliOnizleme'); if (!d || !d.open || durum.sablon !== s) return;
    var k = d.querySelector('.canli-kap');
    if (s.hazirla) { k.innerHTML = '<p class="not">Bu evrakın içeriği MEB planından geliyor. Tam hâlini görmek için “Önizle ve İndir”e bas.</p>'; return; }
    try {
      var dv = tamamla(durum.degerler), bl = yonUygula(s.olustur(dv, aktifP(dv)), s.yonId || s.id);
      var yatay = bl.some(function (b) { return b.t === 'ayar' && b.yatay; }), gen = yatay ? 1123 : 794;
      k.innerHTML = '<div class="sayfa canli-sayfa' + (yatay ? ' yatay-sayfa' : '') + '">' + bloklarHtml(bl) + '</div>';
      var sf = k.firstChild; sf.style.width = gen + 'px'; sf.style.zoom = Math.min(1, (k.clientWidth - 22) / gen);
    } catch (e) { k.innerHTML = '<p class="not">Önizleme şu an çizilemedi. “Önizle ve İndir” ile tam hâlini görebilirsin.</p>'; }
  }

  // Profilden gelen sabit bilgiler formda sorulmaz, yalnızca özet gösterilir
  function okulListesi() {
    return [{ okul: P.okul, il: P.il, ilce: P.ilce, mudur: P.mudur, mudurYrd: P.mudurYrd }].concat(P.okullar || []);
  }
  // Evrak hangi okul için hazırlanıyorsa o okulun bilgileriyle profil
  function aktifP(v) {
    var i = +((v && v._okul) || 0), o = okulListesi()[i];
    if (!i || !o) return P;
    var c = Object.assign({}, P);
    ['okul', 'il', 'ilce', 'mudur'].forEach(function (k) { c[k] = o[k] || P[k]; });
    c.mudurYrd = o.mudurYrd || '';
    return c;
  }
  function profilCipi() {
    if (!profilTamam()) {
      return '<a class="bilgi-cip uyari" href="#/profil">' + window.ikonSvg('bilgi', 'ui') +
        '<span>Kademe, branş, okul, il, ilçe veya müdür bilgisi eksik. Bir kez profile girersen tüm evraklara kendiliğinden yazılır.</span><b>Tamamla</b></a>';
    }
    var ol = okulListesi(), ap = aktifP(durum.degerler);
    var h = '<div class="bilgi-cip">' + window.ikonSvg('okul', 'ui') + '<span>' +
      (ol.length > 1 ? '<select id="okulSec" class="okul-sec">' + ol.map(function (o, i) {
        return '<option value="' + i + '"' + (i === +(durum.degerler._okul || 0) ? ' selected' : '') + '>' + esc(o.okul) + (i ? ' (görevlendirme)' : '') + '</option>';
      }).join('') + '</select>' : '<b>' + esc(ap.okul) + '</b>') +
      '<em id="okulOzet">' + esc(ap.ilce + ' / ' + ap.il + ' · Müdür: ' + ap.mudur + ' · ' + P.ogretmen) + '</em></span><a href="#/profil">Düzenle</a></div>';
    return h;
  }

  // Boş bırakılan tarih alanlarına bugünün tarihini yaz (isteğe bağlı tarihler hariç)
  function otoTarih(a) { return a.tip === 'tarih' && (a.k === 'tarih' || typeof a.v === 'function' || a.oto); }
  function tamamla(v, s) {
    var c = {}, bug = Y.bugun();
    Object.keys(v).forEach(function (k) { c[k] = v[k]; });
    ((s || durum.sablon).alanlar || []).forEach(function (a) { if (otoTarih(a) && !c[a.k]) c[a.k] = bug; });
    if (!c.tarih) c.tarih = c.gunu || c.baslangic || bug;
    // Düzey ("5. sınıf") ve şube seçildiyse belgede şube yazar (5/A)
    if (c._sube && ogrenciliMi(s || durum.sablon) && /^\d{1,2}\.\s*sınıf$/i.test(String(c.sinif || '').trim()) && sinifNo(c._sube) === sinifNo(c.sinif)) c.sinif = c._sube;
    return c;
  }

  function sinifListesi() { var l = Y.siniflar(P); (P.okullar || []).forEach(function (o) { String(o.siniflar || '').split(/[,;\n]/).forEach(function (x) { x = x.trim(); if (x && l.indexOf(x) < 0) l.push(x); }); }); return l; }
  // Branş + girdiği dersler, MEB'deki ders adlarıyla (plan eşleşsin diye)
  function benimDerslerim() { return dersListesi(P); }
  function dersListesi(P) {
    var es0 = App.dersEslestir || function (d) { return d; }, out = [];
    // Ders öğretmenin kademesinde okutulmuyorsa (ilkokulda "Beden Eğitimi ve Spor", lisede ortaokulun "Bilişim Teknolojileri ve Yazılım")
    // aynı adla başlayan o kademenin dersi gelir (Beden Eğitimi ve Oyun); yoksa öğretmenin yazdığı ad kalır, planı olmadığı formda söylenir
    var kar = { ilkokul: [1, 4], ortaokul: [5, 8], lise: [9, 12] }[Y.kademeTur(P)], LST = window.MEB_PLAN_LISTE || {};
    var aralikta = function (gl) { return gl.some(function (g) { g = +g; return g >= kar[0] && g <= kar[1]; }); };
    var es = function (d) {
      if (/^seçmeli /i.test(String(d || '').trim())) return String(d).trim();
      var m = es0(d); if (!kar || !App.dersSiniflari || /^sınıf|okul öncesi|özel eğitim|rehberlik/i.test(String(d))) return m;
      if (aralikta(App.dersSiniflari(m))) return m;
      var kok = String(m).toLocaleLowerCase('tr-TR').split(/\s+/).slice(0, 2).join(' ');
      var alt = Object.keys(LST).filter(function (k) { return k.toLocaleLowerCase('tr-TR').indexOf(kok) === 0 && aralikta(Object.keys(LST[k])); })[0];
      return alt || String(d).trim();
    };
    (P.brans ? [P.brans] : []).concat(P.dersler || []).forEach(function (d) { d = es(d); if (d && out.indexOf(d) < 0) out.push(d); });
    // Sınıf öğretmeninin "Sınıf" diye bir dersi yok: sınıfta okuttuğu ana dersler gelir
    if (Y.kademeKucuk(P) && out.some(function (d) { return /^sınıf/i.test(d); })) {
      out = out.filter(function (d) { return !/^sınıf/i.test(d); });
      var gs = Y.siniflar(P).map(sinifNo).filter(Boolean);
      ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler'].forEach(function (d) {
        var ds = App.dersSiniflari ? App.dersSiniflari(d) : [];
        if (out.indexOf(d) < 0 && (!gs.length || !ds.length || gs.some(function (g) { return ds.indexOf(g) >= 0; }))) out.push(d);
      });
    }
    return out;
  }
  (window.App = window.App || {}).benimDerslerim = benimDerslerim;
  // Branşın öğretmenin kademesindeki ders adı (ilkokulda Beden Eğitimi ve Spor -> Beden Eğitimi ve Oyun)
  window.App.bransDersi = function (p) { p = p || P; if (!p.brans) return ''; return dersListesi(Object.assign({}, p, { dersler: [] }))[0] || p.brans; };

  // Ders seçilen evraklarda sınıf listesi yalnızca o dersin okutulduğu sınıf düzeylerini içerir
  function dersliSinif(a) {
    var s = durum.sablon;
    return a.k === 'sinif' && s && (!s.sinifSerbest || a.coklu) && App.dersSiniflari && s.alanlar.some(function (b) { return b.k === 'ders'; });
  }
  function dersDuzeyNotu(ders) {
    if (!ders || !App.dersSiniflari) return '';
    var pg = Y.siniflar(P).filter(function (x) { return !/yaş|anasınıf/i.test(x); }).map(sinifNo).filter(Boolean); if (!pg.length) return '';
    var kendi = benimDerslerim().some(function (d) { return d === ders || App.dersEslestir(d) === App.dersEslestir(ders); }); if (!kendi) return '';
    var kd = function (x) { return x <= 4 ? 1 : x <= 8 ? 2 : 3; }, pk = pg.map(kd);
    var g = App.dersSiniflari(ders).filter(function (x) { return pk.indexOf(kd(x)) >= 0; });
    if (!g.length || g.some(function (x) { return pg.indexOf(x) >= 0; })) return '';
    return ders + ' ' + g.join(' ve ').replace(/ ve (?=.* ve )/g, ', ') + '. sınıfta okutulur. Bu sınıflara giriyorsan profiline ekle.';
  }
  (window.App = window.App || {}).dersDuzeyNotu = function (d) { return dersDuzeyNotu(d); };
  function sinifOgretmeniMi() { return /sınıf öğret/i.test(P.brans || '') || (Y.kademeTur(P) === 'ilkokul' && /^sınıf/i.test(P.brans || '')); }
  function sinifNo(x) { var m = String(x || '').match(/\d+/); return m ? +m[0] : 0; }
  function gecerliSiniflar(ders, sab) {
    var g = App.dersSiniflari(ders), s = sab || durum.sablon, ar = s && s.sinifAraligi ? s.sinifAraligi(P) : null, kr = dkAraligi(durum.dersKademe);
    if (ar) g = g.filter(function (x) { return ar.indexOf(x) >= 0; });
    if (kr) { var g2 = g.filter(function (x) { return kr.indexOf(x) >= 0; }); if (g2.length) g = g2; }
    var pg = Y.siniflar(P).filter(function (x) { return !/yaş|anasınıf/i.test(x); }).map(sinifNo).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
    // Profil sınıfları yalnız kademeyi belirler: dersin o kademedeki bütün düzeyleri çıkar (Görsel Sanatlar 5-8, Teknoloji ve Tasarım 7-8).
    // Şubeyle hazırlanan evrakta şube/düzey seçimi sinifSecenekleri'nde yapılır. Ders bu kademede hiç okutulmuyorsa
    // (ör. meslek lisesinde Bilişim) öğretmenin kendi dersi için kendi sınıfları çıkar. Sınıf öğretmenine kendi düzeyi yeter.
    if (pg.length && !kr) {
      var kd = function (x) { return x <= 4 ? 1 : x <= 8 ? 2 : 3; }, pk = pg.map(kd), g3 = g.filter(function (x) { return pk.indexOf(kd(x)) >= 0; });
      var kendi = ders && benimDerslerim().some(function (d) { return d === ders || App.dersEslestir(d) === App.dersEslestir(ders); });
      var ort = g.filter(function (x) { return pg.indexOf(x) >= 0; });
      if (sinifOgretmeniMi() && ort.length) g = ort;
      else if (g3.length) g = g3; else if (kendi) g = pg;
    } else if (!kr) {
      // Profilde sınıf yazılı değilse okulun kademesi (ortaokul rehber öğretmeninde 5-8)
      var kt = { ilkokul: [1, 2, 3, 4], ortaokul: [5, 6, 7, 8], lise: [9, 10, 11, 12] }[Y.kademeTur(P)];
      if (kt) { var g4 = g.filter(function (x) { return kt.indexOf(x) >= 0; }); if (g4.length) g = g4; }
    }
    return g;
  }
  (window.App = window.App || {}).gecerliSiniflar = function (d) { return gecerliSiniflar(d); };
  function sinifSecenekleri(ders, sab) {
    // Kurs grubu gibi sınıf düzeyiyle hazırlanan evraklarda yalnız "5. sınıf"; diğerlerinde öğretmenin şubeleri,
    // şubesi olmayan düzeyler için "7. sınıf" (aynı düzey hem "5A" hem "5. sınıf" diye iki kez çıkmaz)
    // Okul öncesi: sınıf düzeyi yok, yalnız yaş grupları (profildeki "5 Yaş A" ve 3-4-5 yaş)
    if (/okul öncesi|anasınıf/i.test(String(ders || ''))) {
      var yl = Y.siniflar(P).filter(function (x) { return /yaş|anasınıf/i.test(x); });
      ['3 Yaş', '4 Yaş', '5 Yaş'].forEach(function (y) { if (!yl.some(function (x) { return x.toLocaleLowerCase('tr-TR').indexOf(y.toLocaleLowerCase('tr-TR')) === 0; })) yl.push(y); });
      return yl;
    }
    var g = gecerliSiniflar(ders, sab), out = [], duzey = (sab || durum.sablon || {}).sinifDuzey || dkAraligi(durum.dersKademe), var_ = {};
    // Bir listede ya yalnız şube ya yalnız düzey olur: dersin düzeylerinde öğretmenin şubesi varsa yalnız şubeler, yoksa yalnız düzeyler.
    // Yaş grupları (5 Yaş A) sınıf düzeyi sayılmaz.
    if (!duzey) Y.siniflar(P).forEach(function (x) { if (!/yaş|anasınıf/i.test(x) && g.indexOf(sinifNo(x)) >= 0 && out.indexOf(x) < 0) { out.push(x); var_[sinifNo(x)] = 1; } });
    if (!out.length) g.forEach(function (n) { out.push(n + '. sınıf'); });
    return out;
  }
  function sinifUyarla() {
    var s = durum.sablon, v = durum.degerler, a = s.alanlar.filter(function (b) { return b.k === 'sinif'; })[0];
    if (!a || !dersliSinif(a)) return;
    // Yaş grubu ("3 Yaş") yalnız okul öncesi dersinde geçerli; sayısı sınıf düzeyi sanılmaz
    var yasMi = function (x) { return /yaş|anasınıf/i.test(String(x || '')) && !/okul öncesi|anasınıf/i.test(String(v.ders || '')); };
    var g = gecerliSiniflar(v.ders), gecerli = !v.sinif || (g.indexOf(sinifNo(v.sinif)) >= 0 && !yasMi(v.sinif)), eski = v.sinif;
    if (a.coklu) gecerli = true;
    if (a.coklu) {
      var opc = sinifSecenekleri(v.ders, s), secc = cokluParca(v.sinif), kalan = secc.filter(function (x) { return opc.indexOf(x) >= 0 || yasMi(x) ? opc.indexOf(x) >= 0 : !/^\d{1,2}\s*(?:[-\/.]?\s*[A-ZÇĞİÖŞÜ]\b|\.?\s*sınıf|yaş)/i.test(x) || g.indexOf(sinifNo(x)) >= 0; }); // elle yazılan sınıf olmayan metin kalır
      if (!kalan.length && opc.length) kalan = [opc[0]];
      v.sinif = kalan.join(', ');
      var gc = document.querySelector('.cip-grup.coklu[data-hedef="f_sinif"]'), ic = $('#f_sinif');
      if (gc) { gc.innerHTML = opc.map(function (o) { return '<button type="button" class="cip' + (kalan.indexOf(o) >= 0 ? ' secili' : '') + '" data-coklu="' + esc(o) + '">' + esc(o) + '</button>'; }).join(''); }
      if (ic) ic.value = v.sinif;
    } else if (a.tip === 'secim') {
      var li = a.se(P, v), lf = li.filter(function (o) { return g.indexOf(sinifNo(o)) >= 0; });
      if (lf.length) li = lf;
      // Evrakın kendi listesi öğretmenin sınıflarıyla örtüşmüyorsa (ör. birleştirilmiş sınıf 1-4) seçilen değer ezilmez
      else if (li.indexOf(v.sinif) >= 0) gecerli = true;
      if (!gecerli || li.indexOf(v.sinif) < 0) v.sinif = typeof a.v === 'function' ? a.v(aktifP(v), v) : li[0];
      var sl = $('#f_sinif'); if (sl) sl.innerHTML = li.map(function (o) { return '<option' + (o === v.sinif ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
    } else {
      var op = sinifSecenekleri(v.ders, s);
      if (!gecerli) v.sinif = op[0] || '';
      // Liste düzeylere döndüyse (kademe düğmesi) şube değeri düzeye çevrilir, şube Şube kutusunda kalır
      else if (v.sinif && op.indexOf(v.sinif) < 0 && sinifNo(v.sinif) && op.indexOf(sinifNo(v.sinif) + '. sınıf') >= 0 && (s.sinifDuzey || op.every(function (o) { return /^\d{1,2}\.\s*sınıf$/i.test(o); }))) {
        if (!/sınıf/i.test(v.sinif) && ogrenciliMi(s)) v._sube = v.sinif; v.sinif = sinifNo(v.sinif) + '. sınıf';
      }
      var ss = document.querySelector('select.serbest-sec[data-hedef="f_sinif"]'), inp = $('#f_sinif');
      if (ss) ss.innerHTML = (v.sinif ? '' : '<option value="" selected>Seç</option>') + op.map(function (o) { return '<option' + (o === v.sinif ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
        '<option value="__baska"' + (v.sinif && op.indexOf(v.sinif) < 0 ? ' selected' : '') + '>' + BASKA + '</option>';
      if (inp) { inp.value = v.sinif; inp.hidden = !v.sinif || op.indexOf(v.sinif) >= 0; }
    }
    if (eski !== v.sinif) bagimlilariGuncelle('sinif');
  }


  // Ders alanının üstünde kademe seçimi: önce kademe, sonra o kademenin dersleri, sonra dersin sınıfları
  var DK = ['Derslerim', 'İlkokul', 'Ortaokul', 'Lise', 'İmam Hatip', 'Müzik / Spor okulu'];
  var DK_AR = { 'İlkokul': [1, 2, 3, 4], 'Ortaokul': [5, 6, 7, 8], 'Lise': [9, 10, 11, 12] };
  function dkUygun(liste) { return !!(window.DERS_KATALOG && liste && liste.some && liste.some(function (x) { return x && x.g; })); }
  function dkAraligi(k) { return DK_AR[k] || null; }
  function okulT() { return String((P.okul || '') + ' ' + (P.kademe || '')).toLocaleLowerCase('tr-TR'); }
  function dkSecenekler(sab) {
    var okul = okulT();
    return DK.filter(function (k) {
      if (k === 'Derslerim') return benimDerslerim().length;
      if (k === 'Müzik / Spor okulu') return /müzik|spor|güzel sanat/.test(okul);
      if (k === 'İmam Hatip') return ihoMu(P);
      // Evrak tek kademeye aitse (ör. birleştirilmiş sınıf: ilkokul) öbür kademeler çıkmaz
      var sb = sab || durum.sablon, ar = sb && sb.sinifAraligi ? sb.sinifAraligi(P) : sb && sb.kt && sb.kt.length === 1 && { ilkokul: [1, 2, 3, 4], ortaokul: [5, 6, 7, 8], lise: [9, 10, 11, 12] }[sb.kt[0]];
      if (ar && DK_AR[k]) return DK_AR[k].some(function (n) { return ar.indexOf(n) >= 0; });
      return true;
    });
  }
  function dkDersleri(k) {
    var C = window.DERS_KATALOG || [], z = [], se = [], ek = function (arr, d) { if (arr.indexOf(d) < 0 && z.indexOf(d) < 0 && se.indexOf(d) < 0) arr.push(d); };
    if (k === 'Derslerim') return benimDerslerim();
    var ar = DK_AR[k], kes = function (s) { return s.some(function (n) { return ar.indexOf(n) >= 0; }); };
    C.forEach(function (d) {
      var al = ar ? (['İlkokul', 'Ortaokul', 'Lise'].indexOf(d.g) >= 0 && kes(d.s))
        : k === 'İmam Hatip' ? ((d.iho || d.g === 'AİHL') && window.okulTuruUygun(d.ad, P) && (Y.kademeTur(P) !== 'ortaokul' || d.s.some(function (n) { return n <= 8; })) && (Y.kademeTur(P) !== 'lise' || d.s.some(function (n) { return n >= 9; })))
        : (d.g === 'Müzik Okulu' || d.g === 'Spor Ortaokulu') && window.okulTuruUygun(d.ad, P);
      if (al) ek(d.t === 'Z' || (k === 'İmam Hatip' && d.iho) ? z : se, d.ad);
    });
    // Müzik, spor ve imam hatip okullarına özel dersler genel kademe listesine girmez
    var ozel = {}; C.forEach(function (d) { if (d.g === 'Müzik Okulu' || d.g === 'Spor Ortaokulu' || d.g === 'AİHL') ozel[d.ad] = 1; });
    C.forEach(function (d) { if (['İlkokul', 'Ortaokul', 'Lise'].indexOf(d.g) >= 0) delete ozel[d.ad]; });
    if (ar) Object.keys(window.MEB_PLAN_LISTE || {}).forEach(function (d) { if (!ozel[d] && kes(Object.keys(window.MEB_PLAN_LISTE[d]).map(Number))) ek(z, d); });
    var sr = function (x, y) { return x.localeCompare(y, 'tr'); };
    z.sort(sr); se.sort(sr);
    var out = [];
    if (z.length) out.push({ g: k === 'İmam Hatip' ? 'Meslek dersleri (zorunlu)' : 'Zorunlu dersler', l: z });
    if (se.length) out.push({ g: 'Seçmeli dersler', l: se });
    return out;
  }
  function dkVarsayilan(ders) {
    var op = dkSecenekler();
    if (ders && benimDerslerim().indexOf(ders) >= 0 && op.indexOf('Derslerim') >= 0) return 'Derslerim';
    var pk = { 'İlkokul': 'İlkokul', 'Ortaokul': 'Ortaokul', 'Lise': 'Lise', 'Meslek Lisesi': 'Lise', 'İmam Hatip': 'İmam Hatip' }[P.kademe];
    if (!ders) return op.indexOf('Derslerim') >= 0 ? 'Derslerim' : (pk || 'Ortaokul');
    var adaylar = (pk ? [pk] : []).concat(op);
    for (var i = 0; i < adaylar.length; i++) if (duzListe(dkDersleri(adaylar[i])).indexOf(ders) >= 0) return adaylar[i];
    return pk || op[0];
  }
  function dkHtml(deger) {
    if (!durum.dersKademe) durum.dersKademe = dkVarsayilan(deger);
    return '<div class="cipler dk-cipler" role="radiogroup" aria-label="Kademe">' + dkSecenekler().map(function (k) {
      return '<button type="button" role="radio" aria-checked="' + (k === durum.dersKademe) + '" class="cip' + (k === durum.dersKademe ? ' secili' : '') + '" data-dk="' + esc(k) + '">' + esc(k) + '</button>';
    }).join('') + '</div><small class="not dk-not">Önce kademeyi seç, sonra dersi seç.</small>';
  }
  function dkBagla() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-dk]'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-dk'); if (k === durum.dersKademe) return;
        durum.dersKademe = k;
        Array.prototype.forEach.call(document.querySelectorAll('[data-dk]'), function (x) { var on = x === b; x.classList.toggle('secili', on); x.setAttribute('aria-checked', on); });
        var liste = dkDersleri(k), duz = duzListe(liste), v = durum.degerler, ss = document.querySelector('select.serbest-sec[data-hedef="f_ders"]'), inp = $('#f_ders');
        if (duz.indexOf(v.ders) < 0) v.ders = duz[0] || '';
        if (ss) ss.innerHTML = secenekHtml(liste, v.ders) + '<option value="__baska">' + BASKA + '</option>';
        if (inp) { inp.value = v.ders; inp.hidden = true; }
        durum.kirli.ders = true;
        bagimlilariGuncelle('ders');
      };
    });
  }

  function alanHtml(a, deger) {
    var id = 'f_' + a.k, h = '<div class="alan" data-k="' + a.k + '"><label for="' + id + '">' + esc(a.l) + '</label>';
    if (a.coklu && dersliSinif(a)) return h + cokluHtml(id, sinifSecenekleri(durum.degerler.ders), deger) + '</div>';
    if (a.tip !== 'secim' && dersliSinif(a)) return h + serbestHtml(id, sinifSecenekleri(durum.degerler.ders), deger) + '</div>';
    switch (a.tip) {
      case 'metin':
        if (a.sinifDugme) { var sdl = sinifListesi().filter(function (x) { return !/yaş|anasınıf/i.test(x); }); if (sdl.length) h += '<div class="cip-grup sinif-dugme" data-hedef="' + id + '">' + sdl.map(function (o) { return '<button type="button" class="cip' + (sdSatir(deger, o) >= 0 ? ' secili' : '') + '" data-sd="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; }
        h += '<textarea id="' + id + '" rows="3">' + esc(deger) + '</textarea>';
        var ks = /^ogrenciler$/.test(a.k) ? Y.kayitliSiniflar().filter(function (x) { return x.ogrenciler.length; }) : [];
        if (ks.length) h += '<select class="listeden-ekle" data-hedef="' + id + '"><option value="">+ Sınıflarım’dan öğrenci ekle</option>' + ks.map(function (x) {
          return '<option value="' + esc(x.ogrenciler.map(function (o) { return (o.no ? o.no + ' ' : '') + o.ad + (a.k === 'ogrenciler' && /Sınıf\)/.test(a.l) ? ' ' + x.ad : ''); }).join('\n')) + '">' + esc(x.ad) + ' (' + x.ogrenciler.length + ' öğrenci)</option>'; }).join('') + '</select>';
        var hl = !ks.length && a.ekleListe ? a.ekleListe(P, durum.degerler || {}) : null;
        if (hl && hl.length) h += '<select class="listeden-ekle" data-hedef="' + id + '"><option value="">+ ' + esc(a.ekleEtiket || 'Listeden ekle') + '</option>' + secenekHtml(hl, null) + '</select>';
        break;
      case 'tarih':
        h += '<input id="' + id + '" type="date" value="' + esc(deger) + '">' +
          (otoTarih(a) ? '<small class="not">Boş bırakırsan bugünün tarihi yazılır.</small>' : ''); break;
      case 'saat':
        h += '<input id="' + id + '" type="time" value="' + esc(deger) + '">'; break;
      case 'sayi':
        h += '<input id="' + id + '" type="number" inputmode="numeric" value="' + esc(deger) + '">'; break;
      case 'secim':
        if (typeof a.se === 'function') a = Object.assign({}, a, { se: a.se(P, durum.degerler || {}) });
        if (a.k === 'ders' && a.serbest && dkUygun(a.se)) { h += dkHtml(deger) + serbestHtml(id, dkDersleri(durum.dersKademe), deger); break; }
        if (a.serbest) {
          h += serbestHtml(id, a.se, deger);
        } else {
          h += '<select id="' + id + '">' + a.se.map(function (o) {
            return '<option' + (o === deger ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        break;
      case 'sinif':
        // Kayıtlı sınıflar açılır listede (Android'de datalist yazılana göre süzülüp öbür sınıfları gizliyordu); elle yazma seçeneği kalır
        var sl = sinifListesi();
        // Alan belli düzeylere aitse (İYEP: 3-4. sınıf) yalnız o düzeyler; öğretmenin o düzeyde şubesi yoksa düzeyler
        if (a.duzeyler) { sl = sl.filter(function (x) { return a.duzeyler.indexOf(sinifNo(x)) >= 0; }); if (!sl.length) sl = a.duzeyler.map(function (n) { return n + '. sınıf'; }); }
        h += sl.length ? serbestHtml(id, sl, deger) : '<input id="' + id + '" value="' + esc(deger) + '" placeholder="ör. 7/A">';
        break;
      case 'gunsaat':
        h += gunSaatHtml(id, deger); break;
      case 'maddeler':
        h += '<div class="maddeler" id="' + id + '"></div><div class="madde-btn"><button type="button" class="kucuk" data-ekle="' + a.k + '">+ Madde ekle</button>' +
          (a.bagli || typeof a.v === 'function' ? '<button type="button" class="kucuk" data-yenile="' + a.k + '">Hazır metni yeniden yükle</button>' : '') + '</div>';
        break;
      default:
        if (a.k === 'ogrenci') {
          // Sınıf düzey olarak seçiliyse ("5. sınıf") solda Şube kutusu: o düzeyin kayıtlı şubeleri, şube seçilince o şubenin öğrencileri
          var sb = subeler(), og = ogrGruplari(ogrKaynak());
          var ic = og.length ? serbestHtml(id, og, deger) : '<input id="' + id + '" type="text" value="' + esc(deger) + '">';
          if (sb) { h += '<div class="ogr-satir"><select id="f__sube" class="ogr-sube" aria-label="Şube"><option value="">Şube</option>' + sb.map(function (x) { return '<option' + (x === durum.degerler._sube ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select><div class="ogr-ad">' + ic + '</div></div>'; break; }
          h += ic; break;
        }
        var dl = a.k === 'ders' ? (a.dersListe ? a.dersListe(P) : App.dersGruplari ? App.dersGruplari(benimDerslerim()) : benimDerslerim()) : [];
        if (a.k === 'ders' && !a.dersListe && dkUygun(dl)) { h += dkHtml(deger) + serbestHtml(id, dkDersleri(durum.dersKademe), deger); break; }
        h += dl.length ? serbestHtml(id, dl, deger) : '<input id="' + id + '" type="text" value="' + esc(deger) + '">';
    }
    if (a.ipucu) h += '<small class="not">' + esc(a.ipucu) + '</small>';
    return h + '</div>';
  }

  // Listeden seçim + "kendim yazacağım" seçeneği (Android'de datalist yazılana göre süzüldüğü için açık liste kullanılır)
  var BASKA = '✎ Listede yok, kendim yazacağım';
  function duzListe(liste) { var o = []; liste.forEach(function (x) { if (x && x.g) o = o.concat(x.l); else o.push(x); }); return o; }
  function secenekHtml(liste, deger) {
    return liste.map(function (o) {
      if (o && o.g) return '<optgroup label="' + esc(o.g) + '">' + secenekHtml(o.l, deger) + '</optgroup>';
      return '<option' + (o === deger ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }
  // Öğrenci listesi: seçili sınıf kayıtlıysa yalnız o sınıfın öğrencileri, değilse bütün sınıflar gruplu
  function ogrGruplari(sinif) {
    var l = Y.kayitliSiniflar().filter(function (x) { return x.ogrenciler.length; }), n = Y.sinifNorm(sinif);
    var bu = n ? l.filter(function (x) { return Y.sinifNorm(x.ad) === n; }) : [];
    // Seçilen sınıfın listesi yoksa başka sınıfın öğrencileri gösterilmez
    return (n ? bu : l).map(function (x) { return { g: x.ad, l: x.ogrenciler.map(function (o) { return o.ad; }) }; });
  }
  // Sınıf değişince öğrenci listesi o sınıfa göre yenilenir; başka sınıfın öğrencisi seçili kalmaz
  // Düzey seçiliyken o düzeyin şubeleri (Sınıflarım ve profil); düzey değilse ya da şube yoksa null
  function subeler() {
    var v = durum.degerler, sn = String(v.sinif || '').trim();
    if (!/^\d{1,2}\.\s*sınıf$/i.test(sn)) { if (v._sube) delete v._sube; return null; }
    var g = sinifNo(sn), out = [], nn = [];
    sinifListesi().concat(Y.kayitliSiniflar().map(function (x) { return x.ad; })).forEach(function (x) {
      if (/yaş|anasınıf/i.test(x) || sinifNo(x) !== g || /^\d{1,2}\.\s*sınıf$/i.test(x)) return;
      var n = Y.sinifNorm(x); if (nn.indexOf(n) < 0) { nn.push(n); out.push(x); }
    });
    if (!out.length) { if (v._sube) delete v._sube; return null; }
    if (v._sube && out.indexOf(v._sube) < 0) delete v._sube;
    if (!v._sube && out.length === 1) v._sube = out[0];
    return out;
  }
  function ogrenciliMi(s) { return !!(s && (s.alanlar || []).some(function (a) { return a.k === 'ogrenci'; })); }
  function ogrKaynak() { var v = durum.degerler; return v._sube && /^\d{1,2}\.\s*sınıf$/i.test(String(v.sinif || '').trim()) ? v._sube : v.sinif; }
  function subeBagla() {
    var sl = $('#f__sube'); if (!sl) return;
    sl.onchange = function () { durum.degerler._sube = sl.value || undefined; if (!sl.value) delete durum.degerler._sube; durum.degerler.ogrenci = ''; var el = $('#f_ogrenci'); if (el) el.value = ''; ogrenciAlaniCiz(); };
  }
  // Öğrenci alanı baştan çizilir (şube kutusu, liste ya da yazı kutusu sınıfa göre değişir)
  function ogrenciAlaniCiz() {
    var a = (durum.sablon.alanlar || []).filter(function (x) { return x.k === 'ogrenci'; })[0], eski = document.querySelector('.alan[data-k="ogrenci"]');
    if (!a || !eski) return;
    var gizli = eski.hidden, t = document.createElement('div'); t.innerHTML = alanHtml(a, durum.degerler.ogrenci || '');
    var yeni = t.firstElementChild; yeni.hidden = gizli; eski.parentNode.replaceChild(yeni, eski);
    alanBagla(a); serbestBagla(yeni); subeBagla();
  }
  function ogrenciListesiYenile() {
    var d0 = durum.degerler.ogrenci || '', og0 = ogrGruplari(ogrKaynak());
    if (d0 && duzListe(og0).indexOf(d0) < 0 && Y.kayitliSiniflar().some(function (x) { return x.ogrenciler.some(function (o) { return o.ad === d0; }); })) durum.degerler.ogrenci = '';
    if (document.querySelector('.alan[data-k="ogrenci"]')) { subeler(); return ogrenciAlaniCiz(); }
    var ss = document.querySelector('select.serbest-sec[data-hedef="f_ogrenci"]'), el = $('#f_ogrenci'); if (!el) return;
    var og = ogrGruplari(ogrKaynak()), adlar = duzListe(og), d = durum.degerler.ogrenci || '';
    // Seçilen sınıfın listesi yoksa liste kalkar, ad elle yazılır; listesi olan sınıfa geçilince liste geri gelir
    if (!og.length) { if (ss) ss.parentNode.removeChild(ss); el.hidden = false; return; }
    if (!ss) { el.insertAdjacentHTML('beforebegin', '<select class="serbest-sec" data-hedef="f_ogrenci"></select>'); ss = el.previousElementSibling; el.classList.add('serbest-yaz'); serbestBagla(el.parentNode); }
    if (d && adlar.indexOf(d) < 0 && Y.kayitliSiniflar().some(function (x) { return x.ogrenciler.some(function (o) { return o.ad === d; }); })) { d = ''; durum.degerler.ogrenci = ''; el.value = ''; }
    // Seçilen sınıfın listesi yoksa liste gizlenir, ad elle yazılır (form yeniden açıldığında da öyle görünür)
    ss.innerHTML = (d ? '' : '<option value="" selected>Seç</option>') + secenekHtml(og, d) + '<option value="__baska"' + (d && adlar.indexOf(d) < 0 ? ' selected' : '') + '>' + BASKA + '</option>';
    el.hidden = !d || adlar.indexOf(d) >= 0;
  }
  function serbestHtml(id, liste, deger) {
    var var_ = duzListe(liste).indexOf(deger) >= 0;
    return '<select class="serbest-sec" data-hedef="' + id + '">' + (deger || !liste.length ? '' : '<option value="" selected>Seç</option>') +
      secenekHtml(liste, deger) +
      '<option value="__baska"' + (!var_ && deger ? ' selected' : '') + '>' + BASKA + '</option></select>' +
      '<input id="' + id + '" type="text" class="serbest-yaz" value="' + esc(deger) + '" placeholder="Buraya yaz"' + (var_ || !deger ? ' hidden' : '') + '>';
  }
  // Birden çok sınıf seçilebilen alan (ör. aylık rapor): derse uygun sınıflar işaretlenir, elle yazma kutusu altta kalır
  function cokluParca(x) { return String(x || '').split(/[,;]+/).map(function (y) { return y.trim(); }).filter(Boolean); }
  function cokluHtml(id, op, deger) {
    var sec = cokluParca(deger);
    return '<div class="cip-grup coklu" data-hedef="' + id + '">' + op.map(function (o) {
      return '<button type="button" class="cip' + (sec.indexOf(o) >= 0 ? ' secili' : '') + '" data-coklu="' + esc(o) + '">' + esc(o) + '</button>';
    }).join('') + '</div><input id="' + id + '" value="' + esc(deger) + '" placeholder="ya da elle yaz: 5/A, 6/B"><small class="not">Birden çok sınıf seçebilirsin.</small>';
  }
  function cokluEsitle(k) {
    var el = $('#f_' + k), g = document.querySelector('.cip-grup.coklu[data-hedef="f_' + k + '"]'); if (!el || !g) return;
    var sec = cokluParca(el.value);
    Array.prototype.forEach.call(g.querySelectorAll('[data-coklu]'), function (b) { b.classList.toggle('secili', sec.indexOf(b.getAttribute('data-coklu')) >= 0); });
  }
  // Sınıf düğmeleri: dokununca kutuya o sınıfın satırı eklenir (öğrenci listesi kayıtlıysa kişi sayısıyla), yeniden dokununca silinir
  function sdIlk(l) { return Y.sinifNorm(String(l || '').trim().split(/[\s,;:–-]+/)[0]); }
  function sdSatir(deger, sinif) { var n = Y.sinifNorm(sinif); return String(deger || '').split('\n').findIndex(function (l) { return n && sdIlk(l) === n; }); }
  function sdKisi(sinif) { var n = Y.sinifNorm(sinif), k = Y.kayitliSiniflar().filter(function (x) { return Y.sinifNorm(x.ad) === n; })[0]; return k && k.ogrenciler.length ? k.ogrenciler.length : 0; }
  function sdToplam(deger) { var t = 0, var_ = true; String(deger || '').split('\n').forEach(function (l) { if (!l.trim()) return; var m = l.match(/(\d+)\s*(kişi|öğrenci)/i), k = m ? +m[1] : sdKisi(l.trim().split(/[\s,;:–-]+/)[0]); if (k) t += k; else var_ = false; }); return var_ ? t : 0; }
  // Gün ve saat kutusu: gün listeden, saat ve dakika ayrı kutularda, aradaki iki nokta sabit. Değer düz yazı olarak saklanır:
  // "Cumartesi 09:00-11:40, Pazar 10:00-12:40". Eski yazılar ("Cuma, Cumartesi 09:00-09:40", "Pazar-11:40") kutulara dağılır.
  var GS_GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  function gsCoz(t) {
    var out = [], bekleyen = [];
    String(t || '').split(/[,;\n]+|\s+ve\s+/).forEach(function (p) {
      var g = GS_GUN.filter(function (x) { return new RegExp('(^|[^a-zçğıöşü])' + x.toLocaleLowerCase('tr-TR') + '(?![a-zçğıöşü])').test(p.toLocaleLowerCase('tr-TR')); })[0];
      var m = p.match(/(\d{1,2})[:.](\d{2})(?:\s*[-–]\s*(\d{1,2})[:.](\d{2}))?/);
      if (!g) return;
      var x = { g: g, a: m ? [m[1].padStart(2, '0'), m[2]] : null, b: m && m[3] ? [m[3].padStart(2, '0'), m[4]] : null };
      if (!x.a) { bekleyen.push(x); return; }
      bekleyen.forEach(function (y) { y.a = x.a; y.b = x.b; out.push(y); }); bekleyen = []; out.push(x);
    });
    bekleyen.forEach(function (y) { out.push(y); });
    out = out.filter(function (x, i) { return out.map(function (y) { return y.g; }).indexOf(x.g) === i; });
    return out.length ? out : [{ g: '', a: null, b: null }];
  }
  function gsYaz(l) {
    return l.filter(function (x) { return x.g; }).map(function (x) {
      var a = x.a && (x.a[0] || x.a[1]) ? (x.a[0] || '00') + ':' + (x.a[1] || '00') : '', b = x.b && (x.b[0] || x.b[1]) ? (x.b[0] || '00') + ':' + (x.b[1] || '00') : '';
      return x.g + (a ? ' ' + a + (b ? '-' + b : '') : '');
    }).join(', ');
  }
  // Bir gün iki satırda seçilemez: başka satırdaki günler listede yer almaz; boş "Gün" yalnız yeni eklenen satırda
  function gsSatir(x, i, tek, dolu) {
    var sa = function (c, v, ph) { return '<input class="gs-s" inputmode="numeric" maxlength="2" data-c="' + c + '" value="' + esc(v || '') + '" placeholder="' + ph + '" aria-label="' + (ph === 'ss' ? 'saat' : 'dakika') + '">'; };
    return '<div class="gs-satir" data-i="' + i + '"><select class="gs-gun" aria-label="Gün">' + (x.g ? '' : '<option value="">Gün</option>') + GS_GUN.filter(function (g) { return g === x.g || !(dolu || []).some(function (d) { return d === g; }); }).map(function (g) { return '<option' + (g === x.g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>' +
      '<span class="gs-saat">' + sa('a0', x.a && x.a[0], 'ss') + '<b>:</b>' + sa('a1', x.a && x.a[1], 'dd') + '</span><span class="gs-ara">–</span>' +
      '<span class="gs-saat">' + sa('b0', x.b && x.b[0], 'ss') + '<b>:</b>' + sa('b1', x.b && x.b[1], 'dd') + '</span>' +
      (tek ? '' : '<button type="button" class="gs-sil" aria-label="Bu günü sil">&times;</button>') + '</div>';
  }
  // Saat kutularının üstünde bir kez "Başlangıç" ve "Bitiş" (satırlarla aynı genişlikte, hizalı)
  function gsBaslik(cok) { return '<div class="gs-bas" aria-hidden="true"><span class="gs-gun"></span><span class="gs-saat">Başlangıç</span><span class="gs-ara">–</span><span class="gs-saat">Bitiş</span>' + (cok ? '<span class="gs-sil"></span>' : '') + '</div>'; }
  function gunSaatHtml(id, deger) {
    var l = gsCoz(deger);
    return '<div class="gunsaat" data-hedef="' + id + '">' + gsBaslik(l.length > 1) + l.map(function (x, i) { return gsSatir(x, i, l.length < 2, l.filter(function (y, j) { return j !== i && y.g; }).map(function (y) { return y.g; })); }).join('') +
      '<button type="button" class="kucuk gs-ekle">+ Gün ekle</button></div><input type="hidden" id="' + id + '" value="' + esc(deger) + '">';
  }
  function gunSaatBagla(kok) {
    Array.prototype.forEach.call((kok || document).querySelectorAll('.gunsaat'), function (w) {
      var inp = document.getElementById(w.getAttribute('data-hedef'));
      var oku = function () {
        return Array.prototype.map.call(w.querySelectorAll('.gs-satir'), function (r) {
          var v = function (c) { var e = r.querySelector('[data-c="' + c + '"]'); return e ? e.value.replace(/\D/g, '') : ''; };
          return { g: r.querySelector('.gs-gun').value, a: v('a0') || v('a1') ? [v('a0'), v('a1')] : null, b: v('b0') || v('b1') ? [v('b0'), v('b1')] : null };
        });
      };
      var bildir = function () { inp.value = gsYaz(oku()); inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change')); };
      var ciz = function (l) { w.innerHTML = gsBaslik(l.length > 1) + l.map(function (x, i) { return gsSatir(x, i, l.length < 2, l.filter(function (y, j) { return j !== i && y.g; }).map(function (y) { return y.g; })); }).join('') + '<button type="button" class="kucuk gs-ekle">+ Gün ekle</button>'; };
      w.onchange = function (e) { if (e.target.classList.contains('gs-gun')) { ciz(oku()); bildir(); } };
      w.oninput = function (e) {
        var el = e.target; if (!el.classList.contains('gs-s')) return;
        el.value = el.value.replace(/\D/g, '').slice(0, 2);
        var c = el.getAttribute('data-c'), n = +el.value;
        if (el.value.length === 2 && (c.charAt(1) === '0' ? n > 23 : n > 59)) el.value = c.charAt(1) === '0' ? '23' : '59';
        // İki rakam yazılınca sıradaki kutuya geçer
        if (el.value.length === 2) { var hep = Array.prototype.slice.call(el.closest('.gs-satir').querySelectorAll('.gs-s')), j = hep.indexOf(el); if (hep[j + 1]) hep[j + 1].focus(); }
        bildir();
      };
      w.onclick = function (e) {
        var l;
        if (e.target.closest('.gs-ekle')) { l = oku(); var son = l[l.length - 1] || {}; l.push({ g: '', a: son.a, b: son.b }); ciz(l); bildir(); var ss = w.querySelectorAll('.gs-gun'); ss[ss.length - 1].focus(); }
        else if (e.target.closest('.gs-sil')) { l = oku(); l.splice(+e.target.closest('.gs-satir').getAttribute('data-i'), 1); ciz(l); bildir(); }
      };
    });
  }
  function serbestBagla(kok) {
    gunSaatBagla(kok);
    Array.prototype.forEach.call((kok || document).querySelectorAll('.cip-grup.sinif-dugme'), function (g) {
      var inp = document.getElementById(g.getAttribute('data-hedef')), k = g.getAttribute('data-hedef').slice(2), a = (durum.sablon.alanlar || []).filter(function (x) { return x.k === k; })[0] || {};
      var esitle = function () { Array.prototype.forEach.call(g.querySelectorAll('[data-sd]'), function (b) { b.classList.toggle('secili', sdSatir(inp.value, b.getAttribute('data-sd')) >= 0); }); };
      g.onclick = function (e) {
        var b = e.target.closest('[data-sd]'); if (!b) return;
        var c = b.getAttribute('data-sd'), ls = inp.value.split('\n').filter(function (l) { return l.trim(); }), i = sdSatir(ls.join('\n'), c);
        if (i >= 0) ls.splice(i, 1); else { var n = a.kisiSay ? sdKisi(c) : 0; ls.push(c + (n ? ' ' + n + ' kişi' : '')); }
        inp.value = ls.join('\n'); inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change'));
        // Ayrı "Öğrenci sayısı" alanı varsa seçilen sınıfların kayıtlı toplamı yazılır (elle değiştirilmediyse)
        var sy = $('#f_sayi'); if (sy && !durum.kirli.sayi) { var t = sdToplam(inp.value); sy.value = t || ''; durum.degerler.sayi = sy.value; }
      };
      inp.addEventListener('input', esitle);
    });
    Array.prototype.forEach.call((kok || document).querySelectorAll('.cip-grup.coklu'), function (g) {
      var inp = document.getElementById(g.getAttribute('data-hedef'));
      g.onclick = function (e) {
        var b = e.target.closest('[data-coklu]'); if (!b) return;
        b.classList.toggle('secili');
        var op = Array.prototype.map.call(g.querySelectorAll('[data-coklu]'), function (x) { return x.getAttribute('data-coklu'); });
        var sec = Array.prototype.filter.call(g.querySelectorAll('[data-coklu].secili'), function () { return true; }).map(function (x) { return x.getAttribute('data-coklu'); });
        var elle = cokluParca(inp.value).filter(function (x) { return op.indexOf(x) < 0; });
        inp.value = sec.concat(elle).join(', ');
        inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change'));
      };
      inp.addEventListener('input', function () { cokluEsitle(g.getAttribute('data-hedef').slice(2)); });
    });
    Array.prototype.forEach.call((kok || document).querySelectorAll('select.serbest-sec'), function (sel) {
      sel.onchange = function () {
        var inp = document.getElementById(sel.getAttribute('data-hedef'));
        if (sel.value === '__baska') { inp.hidden = false; inp.value = ''; inp.focus(); }
        else { inp.hidden = true; inp.value = sel.value; }
        inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change'));
      };
    });
  }

  function maddeCiz(a) {
    var kutu = $('#f_' + a.k), list = durum.degerler[a.k] || [];
    // Plan dosyası form kapandıktan sonra yüklenebilir: form ekranda değilse çizilecek kutu yoktur
    if (!kutu) return;
    kutu.innerHTML = list.map(function (m, i) {
      return '<div class="madde"><div class="madde-ust"><span class="no">' + (i + 1) + '</span>' +
        // Başlık uzunsa kesilmesin: alt satıra kayan tek satırlık kutu (Enter yeni satır açmaz)
        '<textarea class="madde-b" rows="1" data-i="' + i + '" data-p="b" placeholder="' + esc(a.baslikEtiketi || 'Başlık') + '">' + esc(m.b) + '</textarea>' +
        '<button type="button" class="sil" data-sil="' + i + '" aria-label="Sil">&times;</button></div>' +
        '<textarea data-i="' + i + '" data-p="m" rows="2" placeholder="Açıklama">' + esc(m.m) + '</textarea></div>';
    }).join('');
    Array.prototype.forEach.call(kutu.querySelectorAll('[data-p]'), function (el) {
      if (el.classList.contains('madde-b')) el.onkeydown = function (e) { if (e.key === 'Enter') e.preventDefault(); };
      el.oninput = function () {
        if (el.classList.contains('madde-b') && /\n/.test(el.value)) el.value = el.value.replace(/\n+/g, ' ');
        durum.degerler[a.k][+el.getAttribute('data-i')][el.getAttribute('data-p')] = el.value;
        durum.kirli[a.k] = true;
        if (el.tagName === 'TEXTAREA') boyut(el);
      };
    });
    Array.prototype.forEach.call(kutu.querySelectorAll('[data-sil]'), function (el) {
      el.onclick = function () {
        durum.degerler[a.k].splice(+el.getAttribute('data-sil'), 1);
        durum.kirli[a.k] = true; maddeCiz(a);
      };
    });
    otoBoyut(kutu);
  }

  function alanBagla(a) {
    if (a.tip === 'maddeler') {
      maddeCiz(a);
      $('[data-ekle="' + a.k + '"]').onclick = function () {
        durum.degerler[a.k].push({ b: '', m: '' }); durum.kirli[a.k] = true; maddeCiz(a);
      };
      var y = $('[data-yenile="' + a.k + '"]');
      if (y) y.onclick = function () {
        durum.degerler[a.k] = varsayilan(a, durum.degerler); durum.kirli[a.k] = false; maddeCiz(a);
        bildir('Hazır metin yüklendi');
      };
      return;
    }
    var el = $('#f_' + a.k);
    var olay = (el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time') ? 'change' : 'input';
    el.addEventListener(olay, function () {
      durum.degerler[a.k] = el.value;
      durum.kirli[a.k] = true;
      if (el.tagName === 'TEXTAREA') boyut(el);
      bagimlilariGuncelle(a.k);
    });
    if (olay === 'input' && el.getAttribute('list')) el.addEventListener('change', function () { bagimlilariGuncelle(a.k); });
    // Öğrenci seçilince okul numarası ve sınıfı da gelir
    if (a.k === 'ogrenci') el.addEventListener('input', function () {
      var sn = Y.sinifNorm(durum.degerler.sinif);
      Y.kayitliSiniflar().filter(function (x) { return !sn || Y.sinifNorm(x.ad) === sn; }).some(function (x) {
        var o = x.ogrenciler.filter(function (y) { return y.ad === el.value; })[0]; if (!o) return false;
        [['no', o.no], ['sinif', x.ad]].forEach(function (d) { var f = $('#f_' + d[0]); if (f && d[1] && !durum.kirli[d[0]]) { f.value = d[1]; durum.degerler[d[0]] = d[1]; serbestEsitle(d[0]); f.dispatchEvent(new Event('input')); } });
        return true;
      });
    });
    var le = document.querySelector('select.listeden-ekle[data-hedef="f_' + a.k + '"]');
    if (le) le.onchange = function () { if (!le.value) return; el.value = (el.value.trim() ? el.value.trim() + '\n' : '') + le.value; le.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); };
  }

  // Listeli ve "kendim yazacağım" seçenekli alanın değeri kodla değişince açılır liste de aynı değeri gösterir
  function serbestEsitle(k) {
    var el = $('#f_' + k), ss = document.querySelector('select.serbest-sec[data-hedef="f_' + k + '"]'); if (!el || !ss) return;
    var var_ = Array.prototype.some.call(ss.options, function (o) { return o.value === el.value && o.value !== '__baska'; });
    ss.value = var_ ? el.value : '__baska'; el.hidden = var_;
  }
  // Plana dayalı şablonlarda (günlük plan) MEB planını yükleyip bağlı alanları doldur
  function planiYukle() {
    var s = durum.sablon, v = durum.degerler;
    if (!s || !s.planli || !App.planAnahtar) return;
    durum.planBekle = (durum.planBekle || 0) + 1;
    planlariYukle(s, v, function () {
      durum.planBekle--;
      if (durum.sablon === s) bagimlilariGuncelle('_plan');
      // Plan yüklenirken Önizle'ye basıldıysa önizleme şimdi açılır
      if (!durum.planBekle && durum.planSonra) { var f = durum.planSonra; durum.planSonra = null; if (durum.sablon === s && location.hash.indexOf('#/form/' + s.id + '/') === 0) f(); }
    });
  }
  // Şablon birden çok ders/sınıf planına bakıyorsa (birleştirilmiş sınıf) hepsini yükler
  function planlariYukle(s, v, cb) {
    var l = s.planlar ? s.planlar(v) : [[v.ders, v.sinif]], kalan = l.length;
    if (!kalan) return cb();
    l.forEach(function (x) { App.planYukle(App.planAnahtar(x[0], x[1]), function () { if (--kalan === 0) cb(); }); });
  }

  // Koşullu alanlar: yalnızca ilgili seçenek seçiliyken görünür (ör. "Kendi temalarım")
  function kosulluGuncelle() {
    var s = durum.sablon; if (!s) return;
    s.alanlar.forEach(function (a) {
      if (typeof a.goster !== 'function') return;
      var el = document.querySelector('#form .alan[data-k="' + a.k + '"]'); if (!el) return;
      var on = !!a.goster(durum.degerler || {}), ilk = el.hidden && on;
      el.hidden = !on;
      if (ilk) el.classList.add('acilan');
    });
  }
  function alanYenile(b) {
      var once = JSON.stringify(durum.degerler[b.k]);
      durum.degerler[b.k] = varsayilan(b, durum.degerler);
      var oldu = JSON.stringify(durum.degerler[b.k]) !== once;
      if (b.tip === 'maddeler') maddeCiz(b);
      else if (b.tip === 'secim' && b.serbest && (typeof b.se === 'function' || Array.isArray(b.se))) {
        // Listeli ve "kendim yazacağım" seçenekli alan: liste ve seçili satır yeni değere göre yenilenir
        var ss = document.querySelector('select.serbest-sec[data-hedef="f_' + b.k + '"]'), sl2 = typeof b.se === 'function' ? b.se(P, durum.degerler) : b.se, dv = durum.degerler[b.k], inp = $('#f_' + b.k);
        if (ss) ss.innerHTML = sl2.map(function (o) { return '<option' + (o === dv ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
          '<option value="__baska"' + (sl2.indexOf(dv) < 0 ? ' selected' : '') + '>' + BASKA + '</option>';
        if (inp) { inp.value = dv; inp.hidden = sl2.indexOf(dv) >= 0; }
      }
      else if (b.tip === 'secim' && typeof b.se === 'function' && !b.serbest) {
        var sl = $('#f_' + b.k), li = b.se(P, durum.degerler);
        if (li.indexOf(durum.degerler[b.k]) < 0) durum.degerler[b.k] = li[0] || '';
        if (sl) sl.innerHTML = li.map(function (o) { return '<option' + (o === durum.degerler[b.k] ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
      }
      else {
        var el = $('#f_' + b.k); if (el) { el.value = durum.degerler[b.k]; if (el.tagName === 'TEXTAREA') boyut(el); }
        var ss3 = document.querySelector('select.serbest-sec[data-hedef="f_' + b.k + '"]');
        serbestEsitle(b.k);
      }
      return oldu;
  }
  function yenileNotu(b, k) {
    var kutu = document.querySelector('#form .alan[data-k="' + b.k + '"]'); if (!kutu || kutu.querySelector('.yenile-not')) return;
    var ka = (durum.sablon.alanlar.filter(function (x) { return x.k === k; })[0] || {}).l || k;
    var d = document.createElement('div'); d.className = 'bilgi-cip uyari yenile-not';
    d.innerHTML = '<span>“' + esc(String(ka).replace(/\s*\(.*\)\s*$/, '')) + '” değişti. Bu bölümü yeniden doldurayım mı? Elle yazdıkların silinir.</span><button type="button" class="kucuk">Yenile</button>';
    kutu.insertBefore(d, kutu.children[1] || null);
    d.querySelector('button').onclick = function () { durum.kirli[b.k] = false; d.remove(); alanYenile(b); bagimlilariGuncelle(b.k, 1); if (durum.sablon) taslakKaydet(); };
  }
  function bagimlilariGuncelle(k, derin) {
    kosulluGuncelle();
    if (k === 'sinif') ogrenciListesiYenile();
    var degisen = [];
    if (k === 'ders') sinifUyarla();
    if ((k === 'ders' || k === 'sinif' || (durum.sablon.planAlanlari || []).indexOf(k) >= 0) && durum.sablon.planli) planiYukle();
    durum.sablon.alanlar.forEach(function (b) {
      if (!b.bagli || b.bagli.indexOf(k) < 0) return;
      // Elle değiştirilmiş alan sessizce ezilmez ama eskisi de sessizce kalmaz: yenileme önerilir
      if (durum.kirli[b.k]) { if (k.charAt(0) !== '_' && typeof b.v === 'function') yenileNotu(b, k); return; }
      if (alanYenile(b)) degisen.push(b.k);
    });
    // Değişen alana bağlı alanlar da yenilenir (ör. ay → ayın değeri → değerlendirme cümlesi)
    if ((derin || 0) < 3) degisen.forEach(function (x) { bagimlilariGuncelle(x, (derin || 0) + 1); });
    kosulluGuncelle();
  }

  function boyut(el) { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }
  function otoBoyut(r) { Array.prototype.forEach.call((r || document).querySelectorAll('textarea'), boyut); }
  (window.App = window.App || {}).otoBoyut = otoBoyut;
  document.addEventListener('input', function (e) { if (e.target && e.target.tagName === 'TEXTAREA' && e.target.offsetParent) boyut(e.target); });

  // Listede görünen ad dersle başlar ("Bilişim Tekn. ve Yaz. · Zümre Toplantı Tutanağı · Sene başı"); uzun ders adı kısalır.
  // Kayıttaki ad değil, kaydın değerlerinden her açılışta yeniden kurulur: eski kayıtlar da yeni adla görünür. Belge içinde ve Word dosya adında ders tam yazar
  var KISA = [[/Teknolojileri/g, 'Tekn.'], [/Yazılım/g, 'Yaz.'], [/Kültürü/g, 'Kült.'], [/Ahlak Bilgisi/g, 'Ahlak B.'], [/ve Atatürkçülük/g, ''], [/Tarihi/g, 'Tar.'],
    [/Edebiyatı/g, 'Edeb.'], [/Eğitimi/g, 'Eğt.'], [/Bilimleri/g, 'Bil.'], [/Vatandaşlık/g, 'Vat.'], [/Demokrasi/g, 'Dem.'], [/Psikolojik Danışma/g, 'PD'], [/Uygulamaları/g, 'Uyg.']];
  function dersKisa(d) { d = String(d || '').trim(); if (d.length <= 22) return d; KISA.forEach(function (k) { d = d.replace(k[0], k[1]); }); return d.replace(/\s+/g, ' ').trim(); }
  function gorunenAd(b) {
    var s = Sablonlar.bul(b.sablon), v = b.degerler || {}; if (!s) return b.ad || b.sablon;
    var dersli = v.ders && typeof v.ders === 'string' && s.alanlar.some(function (a) { return a.k === 'ders'; });
    var ek = [v.sinif, v.donem, v.kulup, v.ogrenci].filter(function (x) { return x && typeof x === 'string'; }).slice(0, 2);
    var ad = dersli ? dersKisa(v.ders) + ' · ' + s.ad + (ek.length ? ' · ' + ek.join(' · ') : '') : belgeAdi(s, v);
    return /\(kopya\)\s*$/.test(b.ad || '') ? ad + ' (kopya)' : ad;
  }
  (window.App = window.App || {}).belgeAdi = gorunenAd; window.App.dersKisa = dersKisa;
  function belgeAdi(s, v) {
    var ek = v.ders && v.sinif && s.id === 'yillik-plan' ? v.ders + ' ' + v.sinif : [v.sinif, v.donem, v.kulup, v.ogrenci].filter(function (x) { return x && typeof x === 'string'; }).slice(0, 2).join(' · ');
    return s.ad + (ek ? ' - ' + ek : '');
  }

  function kaydet() {
    var s = durum.sablon, v = durum.degerler, simdi = new Date().toISOString();
    (s.alanlar || []).forEach(function (a) { if (a.hatirla && v[a.k] != null && v[a.k] !== '') { HATIRA[a.hatirla] = v[a.k]; try { HATIRA[a.hatirla + '__kaynak'] = hatiraKaynak(hamVarsayilan(a, v)); } catch (e) { delete HATIRA[a.hatirla + '__kaynak']; } } });
    yaz('oe_hatira', HATIRA);
    var eskiBelgeler = JSON.stringify(BELGELER), eskiId = durum.belgeId;
    if (durum.belgeId) {
      BELGELER.forEach(function (b) { if (b.id === durum.belgeId) { b.degerler = v; b.kirli = Object.assign({}, durum.kirli); b.ad = belgeAdi(s, v); b.guncel = simdi; } });
    } else {
      durum.belgeId = 'b' + Date.now().toString(36);
      BELGELER.unshift({ id: durum.belgeId, sablon: s.id, ad: belgeAdi(s, v), olusma: simdi, guncel: simdi, degerler: v, kirli: Object.assign({}, durum.kirli) });
    }
    if (!yaz('oe_belgeler', BELGELER)) { BELGELER = JSON.parse(eskiBelgeler); durum.belgeId = eskiId; return false; }
    // Kaydedilen formun taslağı silinir; önizleme sayfası yenilenirse bu belge açılır
    taslakSil(s.id); yaz('oe_son_belge', durum.belgeId);
    return true;
  }

  // ---------- Form uyarıları: tatile/hafta sonuna düşen tarih, yapılmamış etkinliğin raporu ----------
  var GUN_ADI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  function gunYaz(t) { return Y.tarih(t) + ' ' + GUN_ADI[new Date(t + 'T00:00:00').getDay()]; }
  var HAFTA_SONU = { 'dyk-plan': 2, 'iyep-ders-plan': 2, 'iyep-plan': 2, 'egzersiz-plan': 2, 'ev-ziyareti': 1 };
  function formUyarilari(s, v) {
    var out = [];
    (s.alanlar || []).forEach(function (a) {
      if (a.tip !== 'tarih' || /dogum|bitis|son$/i.test(a.k) || (typeof a.goster === 'function' && !a.goster(v))) return;
      var t = v[a.k], k = Y.kapaliGun && Y.kapaliGun(t, s.mesleki);
      // Hafta sonu yapılabilen çalışmalar (kurs, egzersiz, ev ziyareti): Cumartesi/Pazar uyarısı yok; resmî ve ara tatil uyarısı kalır. Kurslarda imza tarihi (Plan tarihi) için kalır
      if (k && /^(Cumartesi|Pazar)$/.test(k) && (HAFTA_SONU[s.id] === 1 || (HAFTA_SONU[s.id] === 2 && a.k !== 'tarih'))) return;
      if (k) {
        // Ders yılı bitmişse (1 Temmuz) en yakın gün geriye, son çalışma günü önerilir; Eylül değil
        var o = Y.okulGunu(t, 1, s.mesleki), o2 = Y.okulGunu(t, -1, s.mesleki);
        if ((new Date(o) - new Date(t)) / 86400000 > 30 && (new Date(t) - new Date(o2)) / 86400000 <= 30) o = o2; out.push({ m: a.l.replace(/\s*\(.*\)\s*$/, '') + ' ' + Y.tarih(t) + ': okul kapalı (' + k + '). En yakın okul günü ' + gunYaz(o) + '.', alan: a.k, oneri: o }); }
    });
    // Bitiş tarihi başlangıçtan önce olamaz (DYK, seminer dilekçesi vb.)
    var bk = v.baslangic != null ? 'baslangic' : v.baslama != null ? 'baslama' : null;
    if (bk && v.bitis && v[bk] && v.bitis < v[bk]) out.push({ m: 'Bitiş tarihi (' + Y.tarih(v.bitis) + ') başlangıçtan (' + Y.tarih(v[bk]) + ') önce. Tarihleri düzelt.', alan: 'bitis' });
    // Kendi dersi profildeki sınıflarda okutulmuyorsa (ör. Teknoloji ve Tasarım 7-8, sınıflar 5A, 6A) söylenir
    var dn = dersDuzeyNotu(v.ders); if (dn && s.alanlar.some(function (a) { return a.k === 'sinif'; })) out.push({ m: dn, link: ['#/profil', 'Profilime ekle'] });
    // MEB bu ders ve sınıf için plan yayımlamadıysa (ya da uygulamada yoksa) form açılırken söylenir
    if ((s.planli || s.id === 'yillik-plan') && v.ders && v.sinif && sinifNo(v.sinif) && !/okul öncesi/i.test(v.ders) && App.planAnahtar && window.MEB_PLAN_LISTE && !App.planAnahtar(v.ders, v.sinif))
      out.push({ m: v.ders + ' ' + sinifNo(v.sinif) + '. sınıf için MEB planı bulunamadı. Plandan gelen bölümler (tema, konu, çıktılar) boş kalır, onları kendin yazabilirsin.', plan: true });
    if (typeof s.uyari === 'function') { var u = s.uyari(v, P); if (u) out.push({ m: u }); }
    return out;
  }
  function uyariCiz(s) {
    var el = $('#formUyari'); if (!el) return;
    var u = formUyarilari(s, durum.degerler);
    el.innerHTML = u.map(function (x, i) { return '<div class="bilgi-cip uyari tarih-uyari">' + window.ikonSvg('bilgi', 'ui') + '<span>' + esc(x.m) + '</span>' + (x.link ? '<a href="' + x.link[0] + '">' + esc(x.link[1]) + '</a>' : '') + (x.oneri ? '<a href="javascript:void 0" data-oneri="' + i + '">Bunu kullan</a>' : '') + '</div>'; }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('[data-oneri]'), function (b) {
      b.onclick = function () { var x = u[+b.getAttribute('data-oneri')]; durum.degerler[x.alan] = x.oneri; durum.kirli[x.alan] = true; var f = $('#f_' + x.alan); if (f) { f.value = x.oneri; f.dispatchEvent(new Event('change', { bubbles: true })); } uyariCiz(s); };
    });
  }
  (window.App = window.App || {}).formUyarilari = formUyarilari;
  // İndirmeden önce boş kalan alanlar (isteğe bağlı olanlar hariç)
  function bosAlanlar(s, v) {
    return (s.alanlar || []).filter(function (a) {
      if (a.tip === 'maddeler') return a.k === 'sorular' || a.k === 'amaclar' ? !(v[a.k] || []).some(function (m) { return String(m.b || '').trim() || String(m.m || '').trim(); }) : false;
      if (a.k.charAt(0) === '_' || (typeof a.goster === 'function' && !a.goster(v))) return false;
      if (/isteğe bağlı|varsa|boş bırak|seçildiyse|gerekirse/i.test(a.l) || a.k === 'ekler' || (a.tip === 'tarih' && otoTarih(a))) return false;
      var d = v[a.k]; return d == null || String(d).trim() === '';
    }).map(function (a) { return { k: a.k, l: a.l.replace(/\s*\(.*\)\s*$/, '') }; });
  }

  // ---------- Taslak: formda geri basılınca ya da uygulama kapanınca yazılanlar kaybolmasın ----------
  function taslakKaydet() {
    if (!durum.sablon || !durum.degerler) return;
    var t = oku('oe_taslak', {});
    t[durum.sablon.id] = { belgeId: durum.belgeId || null, degerler: durum.degerler, kirli: durum.kirli || {}, zaman: Date.now() };
    yaz('oe_taslak', t);
  }
  function taslakSil(id) { var t = oku('oe_taslak', {}); if (t[id]) { delete t[id]; yaz('oe_taslak', t); } }
  function taslakAl(id, belgeId) {
    var x = oku('oe_taslak', {})[id];
    if (!x || (x.belgeId || null) !== (belgeId || null) || Date.now() - x.zaman > 14 * 86400000) return null;
    return x;
  }

  // ---------- Önizleme ve çıktı ----------
  function bloklarHtml(bl) {
    return bl.map(function (b) {
      switch (b.t) {
        case 'baslik': return '<div class="b-baslik">' + esc(b.m).replace(/\n/g, '<br>') + '</div>';
        case 'bas2': return '<div class="b-bas2">' + esc(b.m) + '</div>';
        case 'p': return '<p class="b-p h-' + (b.h || 'j') + (b.ind ? ' ind' : '') + (b.b ? ' kalin' : '') + '">' + esc(b.m).replace(/\n/g, '<br>') + '</p>';
        case 'liste': return (b.m || []).map(function (s, i) { return '<p class="b-p h-j">' + (b.numara === false ? '- ' : (i + 1) + '. ') + esc(s) + '</p>'; }).join('');
        case 'bosluk': return '<div style="height:' + ((b.n || 1.5) * 0.6) + 'em"></div>';
        case 'sayfa': return '<div class="b-sayfa"></div>';
        case 'tablo': return tabloHtml(b.s, b);
        case 'imza': return imzaHtml(b);
        default: return '';
      }
    }).join('');
  }
  function bosSatir(r) { return r.length > 1 && r.every(function (x, i) { x = String(x == null ? '' : x).trim(); return !x || (i === 0 && /^\d{1,3}\.?$/.test(x)); }); }
  (window.App = window.App || {}).bosSatir = bosSatir;
  function tabloHtml(rows, o) {
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var h = '<table class="b-tablo' + (o.cizgisiz ? ' cizgisiz' : '') + (o.ortala ? ' ortala' : '') + (o.sz && o.sz < 18 ? ' kucuk-yazi' : '') + '"><colgroup>';
    for (var i = 0; i < cols; i++) h += '<col style="width:' + ((o.g && o.g[i]) || (100 / cols)) + '%">';
    h += '</colgroup>';
    rows.forEach(function (r, ri) {
      var bas = o.bas && ri === 0;
      // Elle doldurulacak boş satır yazı sığacak yükseklikte olur (Word'de de aynı)
      h += '<tr' + (!bas && bosSatir(r) ? ' class="bos-satir"' : '') + '>';
      for (var c = 0; c < cols; c++) {
        var tag = bas ? 'th' : 'td', cls = (o.solBaslik && c === 0) ? ' class="kalin"' : '';
        h += '<' + tag + cls + '>' + esc(r[c] == null ? '' : r[c]).replace(/\n/g, '<br>') + '</' + tag + '>';
      }
      h += '</tr>';
    });
    return h + '</table>';
  }
  function imzaHtml(b) {
    var k = b.k || [], n = b.kolon || 3, rows = [];
    for (var i = 0; i < k.length; i += n) {
      var r = [];
      for (var j = 0; j < n; j++) { var p = k[i + j]; r.push(p ? '\n' + (p.ad || '') + '\n' + (p.unvan || '') + '\nİmza' : ''); }
      rows.push(r);
    }
    return tabloHtml(rows, { cizgisiz: true, ortala: true });
  }

  function dosyaAdi(uzanti) {
    var s = durum.sablon, v = tamamla(durum.degerler);
    return (belgeAdi(s, v) + ' ' + Y.tarih(v.tarih)).replace(/[\\/:*?"<>|]/g, '-') + '.' + uzanti;
  }

  function onizleEkrani() {
    if (!durum.sablon) {
      // Sayfa yenilendiyse son önizlenen belgeyi aç
      var sb = oku('oe_son_belge', null), b = sb && BELGELER.filter(function (x) { return x.id === sb; })[0], ss = b && Sablonlar.bul(b.sablon);
      if (!ss) return git('#/');
      durum.sablon = ss; durum.belgeId = b.id; durum.degerler = JSON.parse(JSON.stringify(b.degerler)); durum.kirli = kirliBul(ss, b).kirli;
    }
    if (durum.sablon.hazirla && !durum.hazir) {
      ust('Önizleme', true);
      $('#icerik').innerHTML = '<p class="bos">Plan hazırlanıyor…</p>';
      durum.sablon.hazirla(durum.degerler, function () { durum.hazir = true; onizleEkrani(); durum.hazir = false; });
      return;
    }
    var dv = tamamla(durum.degerler);
    var bl = yonUygula(durum.sablon.olustur(dv, aktifP(dv)), durum.sablon.yonId || durum.sablon.id);
    var yatay = bl.some(function (b) { return b.t === 'ayar' && b.yatay; });
    var ps = document.getElementById('sayfaYonu');
    if (!ps) { ps = document.createElement('style'); ps.id = 'sayfaYonu'; document.head.appendChild(ps); }
    ps.textContent = '@media print { .sayfa { zoom: 1 !important; }  @page { size: A4 ' + (yatay ? 'landscape' : 'portrait') + '; margin: ' + (yatay ? '1.2cm' : '2cm') + '; } }';
    var B = function (id, ik, yazi, cls) { return '<button class="ust-arac' + (cls ? ' ' + cls : '') + '" id="' + id + '" aria-label="' + yazi + '">' + window.ikonSvg(ik, 'ui') + '<span>' + yazi + '</span></button>'; };
    ust('Önizleme', true, '<div class="ust-araclar">' + B('duzenleBtn', 'duzenle', 'Düzenle') + B('pdfBtn', 'pdf', 'PDF', 'vurgu') +
      B('wordKayBtn', 'word', 'Word', 'vurgu') + B('wordPayBtn', 'paylas', 'Paylaş') + '</div>');
    $('#icerik').innerHTML =
      '<div class="onizle-ust">' + window.ikonSvg('goz', 'ui') + '<span><b>' + esc(belgeAdi(durum.sablon, dv)) + '</b>A4 ' + (yatay ? 'yatay' : 'dikey') + ' · ' + Y.tarih(dv.tarih) + '</span></div>' +
      (function () { var b = durum.sablon.id === '_ozel' || durum.bosGizle === durum.belgeId ? [] : bosAlanlar(durum.sablon, dv); durum.ilkBos = b.length ? b[0].k : null; return b.length ? '<div class="bilgi-cip uyari" id="bosUyari">' + window.ikonSvg('bilgi', 'ui') + '<span><b>Boş kalan ' + b.length + ' alan</b>' + esc(b.slice(0, 4).map(function (x) { return x.l; }).join(', ') + (b.length > 4 ? '…' : '')) + '</span><a href="javascript:void 0" id="bosDoldur">Doldur</a><a href="javascript:void 0" id="bosGec">Böyle indir</a></div>' : ''; })() +
      '<div class="cipler yon-cipler" role="radiogroup" aria-label="Sayfa yönü"><button type="button" role="radio" class="cip' + (!yatay ? ' secili' : '') + '" aria-checked="' + !yatay + '" data-yon="dikey">Dikey yazdır</button><button type="button" role="radio" class="cip' + (yatay ? ' secili' : '') + '" aria-checked="' + yatay + '" data-yon="yatay">Yatay yazdır</button></div>' +
      (function () {
        // Belge Öğretmen Dosyası'ndaki bir başlığa uyuyor ve henüz dosyada değilse
        var y = durum.belgeId && App.dosyaYeri ? App.dosyaYeri(durum.belgeId) : null;
        if (!y || y.ekli) return '';
        return '<div class="bilgi-cip" id="onzDosya">' + window.ikonSvg('klasor', 'ui') + '<span><b>Öğretmen Dosyası’na eklensin mi?</b>' + esc(y.a) + '</span><a href="javascript:void 0" id="onzDosyaEkle" data-k="' + esc(y.k) + '">Ekle</a></div>';
      })() +
      formUyarilari(durum.sablon, dv).map(function (x) { return '<div class="bilgi-cip uyari tarih-uyari">' + window.ikonSvg('bilgi', 'ui') + '<span>' + esc(x.m) + '</span></div>'; }).join('') +
      '<div class="sayfa-kap" id="sayfaKap"><div id="sayfa" class="sayfa' + (yatay ? ' yatay-sayfa' : '') + '">' + bloklarHtml(bl) + '</div></div>' +
      '<p class="ipucu">İncelemek için iki parmakla yakınlaştırabilir ya da çift dokunarak büyütebilirsin. Belge doğru görünüyorsa sağ üstten indir. PDF için yazdırma ekranında “PDF olarak kaydet”i seç. Word dosyası Word, WPS veya Google Dokümanlar ile düzenlenebilir.</p>';

    olcekle();
    Array.prototype.forEach.call(document.querySelectorAll('[data-yon]'), function (b) {
      b.onclick = function () { var y = oku('oe_yon', {}); y[durum.sablon.yonId || durum.sablon.id] = b.getAttribute('data-yon'); yaz('oe_yon', y); onizleEkrani(); };
    });
    if ($('#onzDosyaEkle')) $('#onzDosyaEkle').onclick = function () { App.dosyaEkle(this.getAttribute('data-k'), durum.belgeId); $('#onzDosya').remove(); bildir('Öğretmen Dosyası’na eklendi'); };
    if ($('#bosGec')) $('#bosGec').onclick = function () { durum.bosGizle = durum.belgeId; $('#bosUyari').remove(); };
    if ($('#bosDoldur')) $('#bosDoldur').onclick = function () { var k = durum.ilkBos; $('#duzenleBtn').click(); setTimeout(function () { var el = document.getElementById('f_' + k), sel = document.querySelector('[data-hedef="f_' + k + '"]'); var h = el && !el.hidden ? el : sel || el; if (h) { h.scrollIntoView({ block: 'center' }); h.focus(); } }, 350); };
    var docx = function () { return Docx.toBase64(Docx.make(bl)); };
    var MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    $('#pdfBtn').onclick = function () {
      var ad = dosyaAdi('pdf').replace(/\.pdf$/, '');
      if (A && A.printPdfYon) A.printPdfYon(ad, yatay); else if (A) A.printPdf(ad); else window.print();
    };
    $('#wordPayBtn').onclick = function () { if (A) A.shareFile(dosyaAdi('docx'), docx(), MIME); else indir(dosyaAdi('docx'), docx(), MIME); };
    $('#wordKayBtn').onclick = function () {
      var ad = dosyaAdi('docx'), d = docx();
      if (!A) return indir(ad, d, MIME);
      A.saveFile(ad, d, MIME);
      // Kaydedilen dosyayı hemen göster
      setTimeout(function () { A.openFile(ad, d, MIME); }, 400);
    };
    $('#duzenleBtn').onclick = function () { durum.devam = true; history.back(); };
  }

  // Önizlemede seçilen sayfa yönü (evrak türüne göre saklanır) Word, PDF ve önizlemeye uygulanır
  function yonUygula(bl, sid) {
    var y = (oku('oe_yon', {}) || {})[sid];
    if (!y) return bl;
    return [{ t: 'ayar', yatay: y === 'yatay' }].concat(bl.filter(function (b) { return !(b.t === 'ayar' && 'yatay' in b); }));
  }

  // Birden çok kayıtlı belgeyi blok listesine çevirir (planlı şablonlar için önce planı yükler)
  window.App = window.App || {};
  window.App.topluHazirla = function (liste, cb) {
    var out = [], i = 0;
    (function sonraki() {
      if (i >= liste.length) return cb(out);
      var b = liste[i++], s = Sablonlar.bul(b.sablon); if (!s) return sonraki();
      var calis = function () {
        try { var v = tamamla(b.degerler, s), bl = yonUygula(s.olustur(v, aktifP(v)), s.id); out.push({ ad: belgeAdi(s, v), bl: bl, yatay: bl.some(function (x) { return x.t === 'ayar' && x.yatay; }) }); } catch (e) { console.error(e); }
        setTimeout(sonraki, 0);
      };
      if (s.hazirla) s.hazirla(b.degerler, calis); else calis();
    })();
  };
  window.App.bloklarHtml = bloklarHtml;
  window.App.dosyaIndir = indir;

  function olcekle() {
    var k = $('#sayfaKap'), s = $('#sayfa'); if (!k || !s) return;
    var o = Math.min(1, k.clientWidth / (s.classList.contains('yatay-sayfa') ? 1123 : 794));
    s.dataset.taban = o; s.style.zoom = o;
  }
  window.addEventListener('resize', olcekle);

  // Önizlemede iki parmakla yakınlaştırma ve çift dokunuşla büyütme/geri alma (tüm .sayfa-kap sayfaları için)
  (function () {
    var p = null, sonDokunus = 0;
    var mesafe = function (a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
    var taban = function (s) { return +s.dataset.taban || parseFloat(s.style.zoom) || 1; };
    // z0 ölçeğinden z ölçeğine geçerken (mx, my) ekran noktası yerinde kalsın
    function uygula(kap, s, z0, z, mx, my) {
      var r = kap.getBoundingClientRect(), cx = (kap.scrollLeft + mx - r.left) / z0, cy = (my - r.top) / z0;
      s.style.zoom = z;
      kap.classList.toggle('yakin', z > taban(s) * 1.01);
      kap.scrollLeft = cx * z - (mx - r.left);
      window.scrollBy(0, kap.getBoundingClientRect().top + cy * z - my);
    }
    document.addEventListener('touchstart', function (e) {
      var kap = e.target.closest && e.target.closest('.sayfa-kap'); if (!kap) return;
      var s = kap.querySelector('.sayfa'); if (!s) return;
      if (e.touches.length === 2) {
        var a = e.touches[0], b = e.touches[1];
        p = { kap: kap, s: s, d0: mesafe(a, b), z0: parseFloat(s.style.zoom) || 1 };
        e.preventDefault();
      } else if (e.touches.length === 1) {
        var t = Date.now(), d = e.touches[0];
        if (t - sonDokunus < 300) {
          var z0 = parseFloat(s.style.zoom) || 1, tb = taban(s);
          uygula(kap, s, z0, z0 > tb * 1.05 ? tb : Math.min(tb * 2.5, 3), d.clientX, d.clientY);
          e.preventDefault(); sonDokunus = 0;
        } else sonDokunus = t;
      }
    }, { passive: false });
    document.addEventListener('touchmove', function (e) {
      if (!p || e.touches.length !== 2) return;
      e.preventDefault();
      var a = e.touches[0], b = e.touches[1], tb = taban(p.s);
      var z = Math.max(tb, Math.min(tb * 5, p.z0 * mesafe(a, b) / p.d0));
      uygula(p.kap, p.s, parseFloat(p.s.style.zoom) || 1, z, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    }, { passive: false });
    document.addEventListener('touchend', function (e) { if (e.touches.length < 2) p = null; });
  })();

  function indir(ad, b64, mime) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([u], { type: mime }));
    a.download = ad; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- Evraklarım ----------
  var BELGE_ACIK = {};
  var BELGE_KLASOR_SIRA = ['Yıllık Planlar', 'Günlük Planlar', 'DYK ve Egzersiz', 'İYEP', 'BEP ve Destek Eğitimi', 'Dilekçeler', 'Toplantı ve Tutanaklar', 'Kulüp', 'Rehberlik', 'Sınav ve Ölçme', 'Maarif Evrakları', 'Değerler Eğitimi', 'Belirli Günler ve Törenler', 'Aday Öğretmenlik', 'Öğretmen Dosyası', 'Diğer'];
  function belgeKlasoru(s, id) {
    id = id || (s && s.id) || '';
    var kat = (s && s.kat) || '';
    if (/^(yillik-plan|deger-yillik)$/.test(id)) return 'Yıllık Planlar';
    if (/^(gunluk-plan|birlesik-gunluk|oo-gunluk-plan|oo-aylik-plan)$/.test(id)) return 'Günlük Planlar';
    if (/^(dyk-plan|egzersiz-plan)$/.test(id)) return 'DYK ve Egzersiz';
    if (/^iyep-/.test(id)) return 'İYEP';
    if (/^(bep-plan|kaba-degerlendirme|destek-odasi|zep-plan)$/.test(id)) return 'BEP ve Destek Eğitimi';
    if (kat === 'Dilekçeler' || /^d-/.test(id)) return 'Dilekçeler';
    if (kat === 'Toplantılar' || kat === 'Görüşme Formları') return 'Toplantı ve Tutanaklar';
    if (kat === 'Kulüp Evrakları') return 'Kulüp';
    if (kat === 'Sınıf Rehberliği' || kat === 'Rehberlik Araçları') return 'Rehberlik';
    if (kat === 'Sınav Evrakları' || id === 'surec-olcek') return 'Sınav ve Ölçme';
    if (kat === 'Maarif Evrakları') return 'Maarif Evrakları';
    if (kat === 'Değerler Eğitimi') return 'Değerler Eğitimi';
    if (id === 'belirli-gun' || id === 'toren-programi') return 'Belirli Günler ve Törenler';
    if (kat === 'Aday Öğretmenlik') return 'Aday Öğretmenlik';
    if (id === 'ogretmen-dosyasi') return 'Öğretmen Dosyası';
    return 'Diğer';
  }
  function belgelerEkrani() {
    ust('Evraklarım', true);
    if (!BELGELER.length) {
      $('#icerik').innerHTML = '<div class="bos">' + window.ikonSvg('belgelerim', 'bos-ik') + '<p>Henüz kayıtlı belge yok.<br>Bir evrak hazırlayıp kaydettiğinde burada görünür.</p><a class="birincil dugme" href="#/">Evrak hazırla</a></div>';
      return;
    }
    // Kayıtlar konu klasörlerine ayrılır; hiç kaydı olmayan klasör görünmez. Tek klasör varsa açık gelir, açık klasörler ekran yenilenince açık kalır
    var gruplar = {}, sira = [];
    BELGELER.forEach(function (b) {
      var k = belgeKlasoru(Sablonlar.bul(b.sablon), b.sablon);
      if (!gruplar[k]) { gruplar[k] = []; sira.push(k); }
      gruplar[k].push(b);
    });
    sira.sort(function (x, y) { return BELGE_KLASOR_SIRA.indexOf(x) - BELGE_KLASOR_SIRA.indexOf(y); });
    var satir = function (b) {
      var s = Sablonlar.bul(b.sablon);
      return '<div class="satir belge"><a class="ad" href="#/form/' + esc(b.sablon) + '/' + esc(b.id) + '">' + (s ? ikon(s.kat) : '') + '<span>' + esc(gorunenAd(b)) +
        '<small>' + new Date(b.guncel).toLocaleDateString('tr-TR') + '</small></span></a>' +
        '<button class="ikon-btn" data-kopya="' + esc(b.id) + '" aria-label="Kopyala">' + window.ikonSvg('kopya', 'ui') + '</button><button class="ikon-btn tehlike" data-sil="' + esc(b.id) + '" aria-label="Sil">' + window.ikonSvg('sil', 'ui') + '</button></div>';
    };
    $('#icerik').innerHTML = '<div class="kademeli">' + sira.map(function (k) {
      var acik = sira.length === 1 || BELGE_ACIK[k];
      return '<details class="belge-klasor" data-klasor="' + esc(k) + '"' + (acik ? ' open' : '') + '><summary>' + window.ikonSvg('klasor', 'ui') +
        '<b>' + esc(k) + '</b><span class="rozet gri">' + gruplar[k].length + '</span></summary><div class="liste">' + gruplar[k].map(satir).join('') + '</div></details>';
    }).join('') + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll('.belge-klasor'), function (d) {
      d.addEventListener('toggle', function () { BELGE_ACIK[d.getAttribute('data-klasor')] = d.open; });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sil]'), function (btn) {
      btn.onclick = function () {
        if (btn.getAttribute('data-onay') !== '1') { btn.setAttribute('data-onay', '1'); btn.setAttribute('data-zaman', Date.now()); btn.classList.add('onay'); btn.innerHTML = 'Sil?'; return; }
        // Çift dokunuşun ikinci vuruşu onay sayılmaz: "Sil?" görünür olduktan sonra en az 0,4 sn beklenir
        if (Date.now() - (+btn.getAttribute('data-zaman') || 0) < 400) return;
        var id = btn.getAttribute('data-sil');
        BELGELER = BELGELER.filter(function (b) { return b.id !== id; }); yaz('oe_belgeler', BELGELER); belgelerEkrani();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kopya]'), function (btn) {
      btn.onclick = function () {
        var b = BELGELER.filter(function (x) { return x.id === btn.getAttribute('data-kopya'); })[0];
        var simdi = new Date().toISOString();
        var y = { id: 'b' + Date.now().toString(36), sablon: b.sablon, ad: b.ad + ' (kopya)', olusma: simdi, guncel: simdi, degerler: JSON.parse(JSON.stringify(b.degerler)) };
        BELGELER.unshift(y); if (!yaz('oe_belgeler', BELGELER)) { BELGELER.shift(); return; } belgelerEkrani(); bildir('Kopyalandı');
      };
    });
  }

  // ---------- Takvim ----------
  function takvimEkrani() {
    ust('Evrak Takvimi', true);
    var bug = Y.bugun();
    var html = '<label class="anahtar">' + window.ikonSvg('zil', 'ui') + '<span>Bildirimle hatırlat<small>2 gün önce ve aynı gün, 09:00</small></span><input type="checkbox" id="hat"' + (AYAR.hatirlatma ? ' checked' : '') + '></label>' +
      '<div class="kart"><b>Kendi hatırlatmanı ekle</b><div class="yanyana"><input type="date" id="yeniT"><input id="yeniA" placeholder="Ör. DYK raporu teslimi"></div><button class="birincil" id="ekleBtn">Ekle</button></div>' +
      '<div class="liste">';
    tumOlaylar().forEach(function (o) {
      var gecmis = o.d < bug, l = olayLink(o);
      html += '<div class="satir takvim' + (gecmis ? ' gecmis' : '') + '"><span class="tarih">' + Y.tarih(o.d).slice(0, 5) + '<small>' + o.d.slice(0, 4) + '</small></span>' +
        '<span class="ad">' + esc(o.ad) + '<small>' + (o.resmi ? 'MEB takvimi' : o.ozel ? 'Kendi hatırlatman' : 'Önerilen tarih') + (gecmis ? '' : ' · ' + kalanGun(o.d)) + '</small></span>' +
        (l ? '<a class="kucuk" href="' + l + '">Hazırla</a>' : '') +
        (o.ozel ? '<button class="kucuk tehlike" data-osil="' + o.id + '">Sil</button>' : '') + '</div>';
    });
    html += '</div><p class="ipucu">Okulunun tarihleri farklıysa kendi hatırlatmanı ekleyebilirsin. Kaynak: MEB 2026-2027 çalışma takvimi.</p>';
    $('#icerik').innerHTML = html;
    $('#hat').onchange = function () {
      AYAR.hatirlatma = this.checked; yaz('oe_ayar', AYAR);
      if (this.checked && A) A.requestNotifications();
      hatirlatmalariKur();
    };
    $('#ekleBtn').onclick = function () {
      var d = $('#yeniT').value, ad = $('#yeniA').value.trim();
      if (!d || !ad) { bildir('Tarih ve açıklama gir'); return; }
      OZEL.push({ id: 'o' + Date.now().toString(36), d: d, ad: ad }); yaz('oe_takvim', OZEL);
      hatirlatmalariKur(); takvimEkrani(); bildir('Eklendi');
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-osil]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-osil');
        OZEL = OZEL.filter(function (o) { return o.id !== id; }); yaz('oe_takvim', OZEL); hatirlatmalariKur(); takvimEkrani();
      };
    });
  }

  function hatirlatmalariKur() {
    if (!A || !A.setReminders) return;
    var list = [];
    if (AYAR.hatirlatma) {
      tumOlaylar().forEach(function (o, i) {
        var gun = new Date(o.d + 'T09:00:00').getTime();
        list.push({ id: 1000 + i * 2, at: gun - 2 * 86400000, title: '2 gün sonra: ' + o.ad, text: Y.tarih(o.d) + ' · Öğretmen Evrak ile hazırlayabilirsin.' });
        list.push({ id: 1001 + i * 2, at: gun, title: 'Bugün: ' + o.ad, text: Y.tarih(o.d) });
      });
    }
    A.setReminders(JSON.stringify(list));
  }

  // ---------- Profil ----------
  var PROFIL_GRUPLARI = [
    { ad: 'Sınıfların ve zümren', ik: 'sinif', alanlar: [
      { k: 'siniflar', l: 'Girdiğin sınıflar', ph: '5/A, 6/B' },
      { k: 'rehberSinif', l: 'Rehber öğretmeni olduğun sınıf', ph: 'ör. 7/A' },
      { k: 'subeOgretmenleri', l: 'Rehber sınıfına giren öğretmenler (ŞÖK için, her satıra "Ad Soyad - Ders")', metin: true },
      { k: 'zumre', l: 'Zümre öğretmenleri (her satıra "Ad Soyad - Branş Öğretmeni", ilk satır zümre başkanı)', metin: true, not: 'Kendini yazmasan da eklenir. İlk satır zümre başkanıdır.' }] },
    { ad: 'Dilekçe bilgileri', ik: 'kalem', alanlar: [
      { k: 'telefon', l: 'Telefon', tel: 1 },
      { k: 'adres', l: 'Adres', metin: true }] }
  ];
  var OKUL_ALANLARI = [
    { k: 'okul', l: 'Okul adı', ph: 'ör. Atatürk Ortaokulu' }, { k: 'il', l: 'İl', yarim: 1 }, { k: 'ilce', l: 'İlçe', yarim: 1 },
    { k: 'mudur', l: 'Okul müdürünün adı soyadı' }, { k: 'mudurYrd', l: 'Müdür yardımcısının adı soyadı (toplantı tutanakları için)', ph: 'ör. Ayşe Yılmaz', z: false },
    { k: 'siniflar', l: 'Bu okulda girdiğin sınıflar (evrakta okul kendiliğinden seçilir)', ph: 'ör. 6/A, 7/B', z: false, ek: 1 }];
  var DIGER = 'Listede yok, kendim yazacağım';

  function girdi(id, v, a) {
    a = a || {};
    return '<div class="alan' + (a.yarim ? ' yarim' : '') + '" data-k="' + (a.dk || id) + '"><label for="' + id + '">' + esc(a.l) + (a.z ? ' <span class="zorunlu">*</span>' : '') + '</label>' +
      (a.metin ? '<textarea id="' + id + '" rows="3">' + esc(v) + '</textarea>'
        : '<input id="' + id + '"' + (a.tel ? ' type="tel" inputmode="tel"' : '') + ' value="' + esc(v || '') + '" placeholder="' + esc(a.ph || '') + '">') + (a.not ? '<small class="not">' + esc(a.not) + '</small>' : '') + '</div>';
  }
  function secimHtml(id, liste, v, bosYazi) {
    return '<select id="' + id + '"><option value="">' + esc(bosYazi || 'Seç') + '</option>' +
      liste.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }

  // Karakter seçme sayfası: ilk kurulumda profil bilgilerinden sonra gelir, sonra Profil'deki düğmeyle açılır
  function karakterEkrani(ilk) {
    ust('Karakter seç', !ilk);
    var html = '<p class="grup-not">Menüyü açınca seni karşılayan karakter. Dokununca seçilir, istediğin zaman Profil’den değiştirebilirsin.</p>' +
      '<div class="karakter-sec genis-sec" id="karakterSec">' +
      '<button type="button" data-karakter="" class="' + (!AYAR.karakter ? 'secili' : '') + '" aria-label="Karakter yok"><span>Yok</span></button>' +
      KARAKTERLER.map(function (k) { return '<button type="button" data-karakter="' + k + '" class="' + (AYAR.karakter === k ? 'secili' : '') + '" aria-label="' + (KARAKTER_3D[k] ? '3D karakter ' + (+k.slice(1)) : 'Karakter ' + (+k.slice(1))) + '"><img src="karakter/' + k + '.webp" alt="" loading="lazy">' + (KARAKTER_3D[k] ? '<i class="kr-rozet">3D</i>' : '') + '</button>'; }).join('') +
      '</div><div class="karakter-alt"><button class="birincil genis" id="karakterTamam">' + (ilk ? 'Başla' : 'Tamam') + '</button></div>';
    $('#icerik').innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll('[data-karakter]'), function (b) {
      b.onclick = function () {
        AYAR.karakter = b.getAttribute('data-karakter'); yaz('oe_ayar', AYAR);
        Array.prototype.forEach.call(document.querySelectorAll('[data-karakter]'), function (x) { x.classList.toggle('secili', x === b); });
      };
    });
    $('#karakterTamam').onclick = function () {
      if (ilk || yigin.length < 2) { yigin = []; location.replace('#/'); } else history.back();
    };
  }
  function profilEkrani() {
    var ilk = !profilTamam();
    ust(ilk ? 'Hoş geldin' : 'Profil ve okul bilgileri', !ilk);
    // Çalışma kopyası: kaydet'e basılana kadar asıl profil değişmez
    var T = {
      kademe: P.kademe || '', brans: P.brans || '', dersler: (P.dersler || []).slice(),
      okullar: [{ okul: P.okul || '', il: P.il || '', ilce: P.ilce || '', mudur: P.mudur || '', mudurYrd: P.mudurYrd || '' }].concat((P.okullar || []).map(function (o) { return Object.assign({}, o); }))
    };
    if (T.kademe && !KADEMELER[T.kademe]) T.kademe = ({ 'Rehberlik': 'Rehberlik (RAM / PDR)' })[T.kademe] || '';

    var html = ilk ? '<div class="hosgeldin"><div class="logo">' + window.ikonSvg('belgelerim', 'ui') + '</div><h2>Bilgilerini bir kez gir</h2>' +
      '<p>Okul, il, ilçe ve müdür adı her evraka kendiliğinden yazılır. Evrak hazırlarken yalnızca tarih, sınıf gibi değişen bilgileri sorarım.</p></div>'
      : '<p class="acik">Bu bilgiler yalnızca telefonunda saklanır ve evraklara otomatik yazılır.</p>';
    html += '<form id="pform" onsubmit="return false" class="kademeli">' +
      '<div class="grup"><h3>' + window.ikonSvg('profil') + 'Seni tanıyalım</h3><div class="grup-ic">' +
      girdi('p_ogretmen', P.ogretmen, { l: 'Ad Soyad', z: 1, dk: 'ogretmen' }) +
      '<div class="alan" data-k="kademe"><label for="p_kademe">1. Önce kademeni seç <span class="zorunlu">*</span></label>' + secimHtml('p_kademe', KADEME_ADLARI, T.kademe, 'Kademe seç') + '</div>' +
      '<div class="alan" data-k="brans" id="bransKutu"></div>' +
      girdi('p_unvan', P.unvan, { l: 'Unvan (dilekçelerde branştan sonra yazılır)', ph: 'Öğretmeni', dk: 'unvan' }) +
      '</div></div>' +
      '<div class="grup"><h3>' + window.ikonSvg('kitap') + 'Girdiğin dersler</h3><p class="grup-not">Branşın dışında girdiğin dersleri de işaretle. Yıllık plan ve evraklarda bu dersler önce çıkar.</p><div id="dersKutu" class="cipler"></div>' +
      '<div class="yanyana"><input id="dersEkle" placeholder="Listede olmayan ders"><button type="button" class="ikincil" id="dersEkleBtn">Ekle</button></div></div>' +
      '<div class="grup"><h3>' + window.ikonSvg('okul') + 'Okulların</h3><p class="grup-not">Görevlendirmeyle başka okulda da çalışıyorsan ekle. Evrak hazırlarken hangi okul için olduğunu seçersin.</p><div id="okulKutu"></div>' +
      '<button type="button" class="ikincil genis" id="okulEkleBtn">' + window.ikonSvg('arti', 'ui') + 'Görevlendirme okulu ekle</button><div style="height:14px"></div></div>';
    PROFIL_GRUPLARI.forEach(function (g) {
      html += '<div class="grup"><h3>' + window.ikonSvg(g.ik) + esc(g.ad) + '</h3><div class="grup-ic">';
      g.alanlar.forEach(function (a) { html += girdi('p_' + a.k, P[a.k], Object.assign({ dk: a.k }, a)); });
      html += '</div></div>';
    });
    html += '<div class="grup"><h3>' + window.ikonSvg('gunluk') + 'Görünüm</h3><div class="tema-sec" id="temaSec">' +
      [['acik', 'Açık'], ['koyu', 'Koyu'], ['sistem', 'Telefona göre']].map(function (t) {
        return '<button type="button" data-tema="' + t[0] + '" class="' + ((AYAR.tema || 'acik') === t[0] ? 'secili' : '') + '"><i class="tema-ornek ' + t[0] + '"></i>' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div style="height:14px"></div></div>' +
      '<div class="grup"><h3>' + window.ikonSvg('profil') + 'Karakterin</h3><p class="grup-not">Menüyü açınca seni karşılayan karakter.</p>' +
      '<button type="button" class="ikincil genis karakter-dugme" id="karakterSecBtn">' +
      (AYAR.karakter && KARAKTERLER.indexOf(AYAR.karakter) >= 0 ? '<img src="karakter/' + AYAR.karakter + '.webp" alt="">' : '') + 'Karakterini seç</button>' +
      '<div style="height:14px"></div></div>';
    html += '</form><button class="birincil genis" id="pKaydet">' + (ilk ? 'Kaydet ve başla' : 'Kaydet') + '</button>' +
      '<div class="bolum">Yedekleme</div><div class="kart"><span>Telefon değişirse veya uygulamayı silersen bilgilerin kaybolmaması için yedek al.</span>' +
      '<div class="yanyana"><button class="ikincil" id="yedekAl">Yedek al</button><label class="ikincil dugme">Yedeği yükle<input type="file" id="yedekYukle" accept="application/json,.json" hidden></label></div></div>' +
      '<p class="ipucu">Sürüm 1.2 · Kaynaklar: MEB 2026-2027 çalışma takvimi, TYMM çerçeve planları ve iş ve işlemler genelgesi. Evrakları okulunun uygulamasına göre kontrol et.</p>';
    $('#icerik').innerHTML = html;
    otoBoyut();

    function bransCiz() {
      var k = KADEMELER[T.kademe];
      var kutu = $('#bransKutu');
      if (!k) { kutu.innerHTML = '<label>2. Branşın <span class="zorunlu">*</span></label><div class="kilitli">Önce kademeni seç, branşlar ona göre listelenecek.</div>'; return; }
      var listede = k.branslar.indexOf(T.brans) >= 0, diger = T.brans && !listede;
      kutu.innerHTML = '<label for="p_brans">2. Branşın <span class="zorunlu">*</span></label>' +
        secimHtml('p_brans', k.branslar.concat([DIGER]), diger ? DIGER : T.brans, 'Branş seç') +
        (diger || T.bransDiger ? '<input id="p_bransDiger" style="margin-top:8px" placeholder="Branşını yaz" value="' + esc(diger ? T.brans : '') + '">' : '');
      $('#p_brans').onchange = function () {
        if (this.value === DIGER) { T.bransDiger = true; T.brans = ''; }
        else { T.bransDiger = false; T.brans = this.value; if (T.brans && T.dersler.indexOf(T.brans) < 0 && k.dersler.indexOf(T.brans) >= 0) T.dersler.unshift(T.brans); }
        bransCiz(); dersCiz();
        if (T.bransDiger) $('#p_bransDiger').focus();
      };
      var d = $('#p_bransDiger'); if (d) d.oninput = function () { T.brans = this.value.trim(); };
    }
    function dersCiz() {
      var k = KADEMELER[T.kademe], ok = T.okullar.map(function (o, i) { var el = $('#o_' + i + '_okul'); return el ? el.value : o.okul; }).join(' ');
      var sn = T.okullar.map(function (o, i) { var el = $('#o_' + i + '_siniflar'); return el ? el.value : (o.siniflar || ''); }).join(',') + ',' + (($('#p_siniflar') || {}).value || T.siniflar || '');
      var liste = (k ? k.dersler : []).filter(function (d) { return window.okulTuruUygun(d, { okul: ok, kademe: T.kademe, siniflar: sn }); });
      T.dersler.forEach(function (d) { if (liste.indexOf(d) < 0) liste.unshift(d); });
      $('#dersKutu').innerHTML = liste.length ? liste.map(function (d) {
        return '<button type="button" class="cip' + (T.dersler.indexOf(d) >= 0 ? ' secili' : '') + '" data-ders="' + esc(d) + '">' + esc(d) + '</button>';
      }).join('') : '<div class="kilitli">Kademeni seçince o kademenin dersleri burada listelenir.</div>';
      Array.prototype.forEach.call(document.querySelectorAll('[data-ders]'), function (b) {
        b.onclick = function () {
          var d = b.getAttribute('data-ders'), i = T.dersler.indexOf(d);
          if (i >= 0) T.dersler.splice(i, 1); else T.dersler.push(d);
          b.classList.toggle('secili', i < 0);
        };
      });
    }
    function okulOku() {
      T.okullar.forEach(function (o, i) { OKUL_ALANLARI.forEach(function (a) { var el = $('#o_' + i + '_' + a.k); if (el) o[a.k] = el.value.trim(); }); });
    }
    function okulCiz() {
      $('#okulKutu').innerHTML = T.okullar.map(function (o, i) {
        return '<div class="okul-kart' + (i ? ' ek' : '') + '"><div class="okul-bas"><b>' + (i ? 'Görevlendirme okulu ' + i : 'Kadrolu olduğun okul') + '</b>' +
          (i ? '<button type="button" class="ikon-btn tehlike" data-osil="' + i + '" aria-label="Okulu kaldır">' + window.ikonSvg('sil', 'ui') + '</button>' : '') + '</div><div class="grup-ic">' +
          OKUL_ALANLARI.filter(function (a) { return i || !a.ek; }).map(function (a) { return girdi('o_' + i + '_' + a.k, o[a.k], Object.assign({ z: !i, dk: i ? 'o' + i + a.k : a.k }, a)); }).join('') + '</div></div>';
      }).join('');
      // Okul adı değişince ders listesi okul türüne göre yenilenir
      Array.prototype.forEach.call(document.querySelectorAll('[id$="_okul"]'), function (el) { if (/^o_\d+_okul$/.test(el.id)) el.addEventListener('change', function () { dersCiz(); }); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-osil]'), function (b) {
        b.onclick = function () { okulOku(); T.okullar.splice(+b.getAttribute('data-osil'), 1); okulCiz(); };
      });
    }
    // Kaydet'e basılmadan çıkılırsa yazılanlar taslakta kalır, sayfa açılınca geri gelir
    var pt = oku('oe_taslak', {})._profil;
    if (pt && pt.T) {
      Object.assign(T, pt.T); $('#p_kademe').value = T.kademe;
      bransCiz(); dersCiz(); okulCiz();
      Object.keys(pt.g || {}).forEach(function (id) { var el = document.getElementById(id); if (el && el.id !== 'p_kademe' && el.id !== 'p_brans') el.value = pt.g[id]; });
      var pc = document.createElement('div'); pc.className = 'bilgi-cip uyari';
      pc.innerHTML = window.ikonSvg('kaydet', 'ui') + '<span>Kaydetmeden çıktığın bilgiler geri getirildi. Alttaki Kaydet’e basmayı unutma.</span><a href="javascript:void 0" id="pTaslakSil">Vazgeç</a>';
      $('#pform').parentNode.insertBefore(pc, $('#pform'));
      $('#pTaslakSil').onclick = function () { var t = oku('oe_taslak', {}); delete t._profil; yaz('oe_taslak', t); profilEkrani(); };
    } else { bransCiz(); dersCiz(); okulCiz(); }
    // "Profilim'den ekle" bağlantısından gelince doğrudan dersler ve sınıflar bölümüne iner
    if (/^#\/profil\/dersler/.test(location.hash)) setTimeout(function () { var d = $('#dersKutu'); if (d) d.closest('.grup').scrollIntoView({ block: 'start' }); }, 50);
    var pDurum = function () {
      okulOku(); var g = {};
      Array.prototype.forEach.call(document.querySelectorAll('#pform input[id], #pform textarea[id]'), function (el) { g[el.id] = el.value; });
      return { T: JSON.parse(JSON.stringify(T)), g: g };
    };
    var pIlk = pt && pt.T ? '' : JSON.stringify(pDurum());
    var pSakla = function () {
      if (!document.getElementById('pform')) return;
      var d = pDurum(), t = oku('oe_taslak', {});
      if (JSON.stringify(d) === pIlk) delete t._profil; else { d.zaman = Date.now(); t._profil = d; }
      yaz('oe_taslak', t);
    };
    $('#pform').addEventListener('input', pSakla); $('#pform').addEventListener('change', pSakla); $('#pform').addEventListener('click', function () { setTimeout(pSakla, 0); });
    $('#p_kademe').onchange = function () {
      T.kademe = this.value;
      var k = KADEMELER[T.kademe];
      if (k && k.branslar.indexOf(T.brans) < 0 && !T.bransDiger) T.brans = '';
      bransCiz(); dersCiz();
    };
    $('#dersEkleBtn').onclick = function () {
      var d = $('#dersEkle').value.trim(); if (!d) return;
      if (T.dersler.indexOf(d) < 0) T.dersler.unshift(d);
      $('#dersEkle').value = ''; dersCiz();
    };
    $('#okulEkleBtn').onclick = function () {
      okulOku();
      var a = T.okullar[0];
      T.okullar.push({ okul: '', il: a.il, ilce: a.ilce, mudur: '', mudurYrd: '' }); okulCiz();
      $('#o_' + (T.okullar.length - 1) + '_okul').focus();
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-tema]'), function (b) {
      b.onclick = function () {
        AYAR.tema = b.getAttribute('data-tema'); yaz('oe_ayar', AYAR); temaUygula();
        Array.prototype.forEach.call(document.querySelectorAll('[data-tema]'), function (x) { x.classList.toggle('secili', x === b); });
      };
    });

    $('#karakterSecBtn').onclick = function () { git('#/karakter'); };
    $('#pKaydet').onclick = function () {
      okulOku();
      P.ogretmen = $('#p_ogretmen').value.trim();
      P.unvan = $('#p_unvan').value.trim();
      P.kademe = T.kademe; P.brans = T.brans;
      P.dersler = T.dersler.slice();
      if (P.brans && P.dersler.indexOf(P.brans) < 0 && KADEMELER[P.kademe] && KADEMELER[P.kademe].dersler.indexOf(P.brans) >= 0) P.dersler.unshift(P.brans);
      var ana = T.okullar[0];
      P.okul = ana.okul; P.il = ana.il; P.ilce = ana.ilce; P.mudur = ana.mudur; P.mudurYrd = ana.mudurYrd || '';
      P.okullar = T.okullar.slice(1).filter(function (o) { return o.okul; });
      PROFIL_GRUPLARI.forEach(function (g) { g.alanlar.forEach(function (a) { P[a.k] = $('#p_' + a.k).value.trim(); }); });
      yaz('oe_profil', P);
      var tp = oku('oe_taslak', {}); if (tp._profil) { delete tp._profil; yaz('oe_taslak', tp); }
      if (App.profilSiniflariniEkle) App.profilSiniflariniEkle();
      var eksik = [['ogretmen', 'Ad Soyad'], ['kademe', 'Kademe'], ['brans', 'Branş'], ['okul', 'Okul adı'], ['il', 'İl'], ['ilce', 'İlçe'], ['mudur', 'Müdür adı']]
        .filter(function (x) { return !P[x[0]]; });
      Array.prototype.forEach.call(document.querySelectorAll('#pform .alan'), function (el) {
        el.classList.toggle('hata', eksik.some(function (x) { return x[0] === el.getAttribute('data-k'); }));
      });
      if (eksik.length) {
        bildir('Eksik: ' + eksik.map(function (x) { return x[1]; }).join(', '));
        var ilkHata = document.querySelector('#pform .alan.hata'); if (ilkHata) ilkHata.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      bildir('Kaydedildi. Bilgilerin evraklara otomatik yazılacak.');
      // İlk kurulumda bilgilerden sonra karakter seçme sayfası gelir; sonraki kayıtlarda gelmez
      if (ilk) { ilkKurulum = false; yigin = []; location.replace('#/karakter/ilk'); return; }
      if (ilkKurulum || yigin.length < 2) { ilkKurulum = false; yigin = []; location.replace('#/'); } else history.back();
    };
    $('#yedekAl').onclick = function () {
      // Uygulamanın bütün kayıtları (sınıflar, ders programı, çizelgeler, sınavlar, Öğretmen Dosyası, ek ders...) yedeğe girer
      var tum = {};
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^oe_/.test(k)) tum[k] = oku(k, null); }
      var veri = JSON.stringify({ surum: 2, profil: P, belgeler: BELGELER, takvim: OZEL, ayar: AYAR, hatira: HATIRA, tum: tum });
      var b64 = Docx.toBase64(new TextEncoder().encode(veri));
      var ad = 'ogretmen-evrak-yedek-' + Y.bugun() + '.json';
      if (A) A.saveFile(ad, b64, 'application/json'); else indir(ad, b64, 'application/json');
    };
    $('#yedekYukle').onchange = function () {
      var f = this.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var d = JSON.parse(r.result);
          var nesne = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
          // Yazmadan önce denetle: geçersizse hiçbir kayda dokunulmaz
          if (!nesne(d) || !nesne(d.profil) || (d.belgeler != null && !Array.isArray(d.belgeler)) || (d.takvim != null && !Array.isArray(d.takvim)) ||
            (d.ayar != null && !nesne(d.ayar)) || (d.hatira != null && !nesne(d.hatira)) || (d.tum != null && !nesne(d.tum))) throw new Error();
          // Belgeler gerçek belge kaydı olmalı; başka bir uygulamanın "profil" içeren dosyası bizim yedeğimiz sayılmaz
          var belgeMi = function (b) { return nesne(b) && GUVENLI_ID.test(b.sablon) && GUVENLI_ID.test(b.id) && (b.degerler == null || nesne(b.degerler)); };
          var dizi = function (x, f) { return x == null || (Array.isArray(x) && x.every(f)); };
          if (!dizi(d.belgeler, belgeMi) || !dizi(d.takvim, nesne)) throw new Error();
          var bizim = d.surum === 2 ? nesne(d.tum) && Object.keys(d.tum).some(function (k) { return /^oe_/.test(k); })
            : Array.isArray(d.belgeler) && ['ogretmen', 'kademe', 'okul', 'brans', 'egitimYili', 'okullar'].some(function (k) { return k in d.profil; });
          if (!bizim) throw new Error();
          if (d.tum) { var t = d.tum, tt = { oe_profil: nesne, oe_ayar: nesne, oe_hatira: nesne, oe_belgeler: function (x) { return dizi(x, belgeMi); }, oe_takvim: function (x) { return dizi(x, nesne); } };
            Object.keys(tt).forEach(function (k) { if (t[k] != null && !tt[k](t[k])) throw new Error(); }); }
          P = d.profil; BELGELER = d.belgeler || []; HATIRA = d.hatira || HATIRA; yaz('oe_hatira', HATIRA); OZEL = d.takvim || []; AYAR = d.ayar || AYAR;
          yaz('oe_profil', P); yaz('oe_belgeler', BELGELER); yaz('oe_takvim', OZEL); yaz('oe_ayar', AYAR);
          // Yeni yedeklerde bütün kayıtlar var; eski yedekler yukarıdaki dört kayıtla açılmaya devam eder
          if (d.tum) Object.keys(d.tum).forEach(function (k) { if (/^oe_/.test(k) && d.tum[k] != null) yaz(k, d.tum[k]); });
          hatirlatmalariKur(); bildir('Yedek yüklendi');
          setTimeout(function () { location.replace(location.href.split('#')[0] + '#/'); location.reload(); }, 600);
        } catch (e) { bildir('Bu dosya geçerli bir yedek değil'); }
      };
      r.readAsText(f);
    };
  }

  // ---------- Modüllere açılan arayüz ----------
  var App = window.App = window.App || {};
  App.ekranlar = App.ekranlar || {};
  // Yalnız profildeki ders ve sınıfları (ya da Sınıflarım'daki sınıfları) gösteren ekranların altındaki not
  App.profilNotu = function (tur) {
    if (tur === 'sinif') return '<p class="profil-notu">Burada yalnız Sınıflarım’a eklediğin sınıflar görünür. Eksik varsa <a href="#/siniflar">Sınıflarım’dan ekleyebilirsin</a>.</p>';
    return '<p class="profil-notu">Burada yalnız profilindeki dersler ve sınıflar görünür. Eksik varsa <a href="#/profil/dersler">Profilim’den ekleyebilirsin</a>.</p>';
  };
  App.esc = esc; App.ust = ust; App.bildir = bildir; App.git = git; App.oku = oku; App.okuT = okuT; App.yaz = yaz;
  App.ikon = ikon; App.CHEV = CHEV; App.profil = function () { return P; }; App.indir = indir;
  App.belgeler = function () { return BELGELER; };
  // Formu açmadan, varsayılan değerlerle belge kaydeder (toplu yıllık plan için)
  // Kaydetmeden, verilen değerlerle bütün alanları varsayılanlarıyla doldurur (toplu indirme için)
  App.degerlerDoldur = function (sablonId, on) {
    var s = Sablonlar.bul(sablonId), v = Object.assign({}, on || {});
    if (s) s.alanlar.forEach(function (a) { if (v[a.k] == null) v[a.k] = varsayilan(a, v); });
    return v;
  };
  App.belgeEkle = function (sablonId, on) {
    var s = Sablonlar.bul(sablonId); if (!s) return null;
    var v = Object.assign({}, on || {});
    s.alanlar.forEach(function (a) { if (v[a.k] == null) v[a.k] = varsayilan(a, v); });
    var simdi = new Date().toISOString(), b = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), sablon: s.id, ad: belgeAdi(s, v), olusma: simdi, guncel: simdi, degerler: v };
    BELGELER.unshift(b); if (!yaz('oe_belgeler', BELGELER)) { BELGELER.shift(); return null; } return b;
  };
  App.onizle = function (ad, bloklar, tarihStr) {
    // Sayfa yönü ekran başına saklansın diye her özel önizleme kendi anahtarını alır (ders programı, sınıf listesi…)
    var ek = String(location.hash || '').replace(/^#\/?/, '').split('/')[0] || 'ozel';
    durum.sablon = { id: '_ozel', yonId: '_ozel:' + ek, ad: ad, alanlar: [], olustur: function () { return bloklar; } };
    durum.degerler = { tarih: tarihStr || Y.bugun() }; durum.belgeId = null;
    git('#/onizle');
  };

  // ---------- Başlat ----------
  if (A && AYAR.hatirlatma && !AYAR.izinIstendi) {
    AYAR.izinIstendi = true; yaz('oe_ayar', AYAR);
    A.requestNotifications();
  }
  hatirlatmalariKur();
  if (!profilTamam() && !AYAR.sihirbaz) { AYAR.sihirbaz = true; yaz('oe_ayar', AYAR); ilkKurulum = true; history.replaceState(null, '', '#/profil'); }
  ciz();
})();
