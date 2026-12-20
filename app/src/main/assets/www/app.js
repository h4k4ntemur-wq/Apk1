(function () {
  'use strict';

  var Y = Sablonlar.yardimci;
  var A = window.Android || null;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  // ---------- Depolama ----------
  function oku(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function yaz(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  var P = oku('oe_profil', { egitimYili: '2026-2027', unvan: 'Öğretmeni' });
  var BELGELER = oku('oe_belgeler', []);
  var OZEL = oku('oe_takvim', []);
  var AYAR = oku('oe_ayar', { hatirlatma: true, izinIstendi: false });

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function bildir(m) {
    if (A && A.toast) { A.toast(m); return; }
    var t = $('#toast'); t.textContent = m; t.classList.add('acik');
    clearTimeout(bildir._t); bildir._t = setTimeout(function () { t.classList.remove('acik'); }, 2500);
  }
  var ZORUNLU = ['ogretmen', 'brans', 'okul', 'il', 'ilce', 'mudur'];
  function profilTamam() { return ZORUNLU.every(function (k) { return P[k] && String(P[k]).trim(); }); }

  // ---------- İkonlar ----------
  var KAT_IK = {
    'Toplantılar': 'zumre', 'Görüşme Formları': 'sohbet', 'Sınıf Rehberliği': 'pusula', 'Kulüp Evrakları': 'bayrak',
    'Maarif Evrakları': 'maarif', 'Planlar': 'yillik', 'Evraklar': 'belgelerim', 'Sınıf İşlemleri': 'sinif',
    'Takvim ve Diğer': 'takvim', 'Dilekçeler': 'kalem', 'Aday Öğretmenlik': 'fidan', 'Diğer Evraklar': 'klasor',
    'Rehberlik Araçları': 'pusula'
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
    document.body.classList.toggle('onizleme-modu', ekran === 'onizle');
    cekmeceIsaretle(h);
    if (ekran === 'form') return formEkrani(parca[1], parca[2], parca[3]);
    if (ekran === 'onizle') return onizleEkrani();
    if (ekran === 'belgeler') return belgelerEkrani();
    if (ekran === 'takvim') return takvimEkrani();
    if (ekran === 'profil') return profilEkrani();
    if (ekran === 'kategori') return kategoriEkrani(parca[1]);
    if (ekran === 'bolum') return bolumEkrani(+parca[1] || 0);
    if (App.ekranlar[ekran]) return App.ekranlar[ekran](parca);
    return anaEkran();
  }

  // Üst çubuk: ana ekranlarda menü, alt ekranlarda geri düğmesi
  function ust(baslik, geri) {
    document.body.classList.toggle('ana', !geri);
    $('#ust').innerHTML = '<button class="ust-btn" id="ustSol" aria-label="' + (geri ? 'Geri' : 'Menü') + '">' + window.ikonSvg(geri ? 'geri' : 'menu', 'ui') + '</button>' +
      '<h1>' + esc(baslik) + '</h1>' +
      (geri ? '<button class="ust-btn" id="ustMenu" aria-label="Menü">' + window.ikonSvg('menu', 'ui') + '</button>' : '');
    $('#ustSol').onclick = function () { if (geri) history.back(); else cekmece(true); };
    if (geri) $('#ustMenu').onclick = function () { cekmece(true); };
  }
  window.addEventListener('scroll', function () {
    var u = document.getElementById('ust'); if (u) u.classList.toggle('golgeli', window.scrollY > 6);
  }, { passive: true });

  // ---------- Yan menü ----------
  function cekmece(ac) {
    var b = document.body, acik = b.classList.contains('cek-acik');
    if (ac === acik) return;
    if (ac) cekmeceDoldur();
    b.classList.toggle('cek-acik', ac);
    $('#cekmece').setAttribute('aria-hidden', ac ? 'false' : 'true');
  }
  function cekmeceDoldur() {
    var ad = P.ogretmen || 'Öğretmen', bas = ad.trim().charAt(0).toLocaleUpperCase('tr-TR') || 'Ö';
    $('#cekUst').innerHTML = '<div class="avatar">' + esc(bas) + '</div><b>' + esc(ad) + '</b><span>' +
      esc([P.brans, P.okul].filter(Boolean).join(' · ') || 'Profilini doldurmak için dokun') + '</span>';
    $('#cekUst').onclick = function () { git('#/profil'); };
    var l = [
      ['#/', 'ev', 'Ana sayfa'], ['#/belgeler', 'belgelerim', 'Belgelerim'], ['#/takvim', 'takvim', 'Takvim ve ajanda'],
      ['#/siniflar', 'sinif', 'Sınıflarım'], ['#/program', 'program', 'Ders programım'], ['#/profil', 'profil', 'Profil ve okul bilgileri']
    ];
    var h = l.map(function (x) { return '<a href="' + x[0] + '" data-h="' + x[0] + '">' + window.ikonSvg(x[1]) + x[2] + '</a>'; }).join('');
    h += '<div class="cek-baslik">EVRAK BÖLÜMLERİ</div>';
    App.menu.forEach(function (bol, i) {
      h += '<a href="#/bolum/' + i + '" data-h="#/bolum/' + i + '" class="r' + (i % 5) + '">' + window.ikonSvg(BOLUM_IK[i] || 'klasor') + esc(bol.ad) + '</a>';
    });
    $('#cekListe').innerHTML = h;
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
    return Takvim.concat(OZEL.map(function (o) { return { d: o.d, ad: o.ad, ozel: true, id: o.id }; }))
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

  function anaEkran() {
    ust('Öğretmen Evrak');
    var bugunYazi = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    var ad = P.ogretmen ? P.ogretmen.split(' ')[0] : '';
    var html = '<section class="kahraman"><small>' + esc(bugunYazi) + '</small>' +
      '<h2>' + selamla() + (ad ? ', ' + esc(ad) : '') + '</h2>' +
      '<p>' + (profilTamam() ? esc([P.brans, P.okul].filter(Boolean).join(' · ')) : 'Hangi evrakı hazırlayalım?') + '</p>' +
      '<div class="ara">' + window.ikonSvg('ara', 'ui') + '<input id="ara" type="search" placeholder="Evrak ara: zümre, izin, kulüp…"></div></section>' +
      '<div id="araSonuc"></div><div id="anaIcerik" class="kademeli">';

    if (!profilTamam()) {
      html += '<a class="kart uyari" href="#/profil">' + window.ikonSvg('okul') + '<span><b>Okul bilgilerini bir kez gir</b>Okul, il, ilçe ve müdür adı tüm evraklara kendiliğinden yazılsın.</span></a>';
    }

    var y = yaklasanlar(6);
    if (y.length) {
      html += '<div><div class="bolum">Yaklaşanlar<a href="#/takvim">Tümü</a></div><div class="serit">';
      y.forEach(function (o) {
        var l = olayLink(o);
        html += '<a class="yaklasan" href="' + (l || '#/takvim') + '"><span class="rozet">' + kalanGun(o.d) + '</span><b>' + esc(o.ad) + '</b><small>' + Y.tarih(o.d) + (l ? ' · Hazırla' : '') + '</small></a>';
      });
      html += '</div></div>';
    }

    html += '<div><div class="bolum">Sınıfa göre yıllık plan</div><div class="sinif-serit">';
    for (var sn = 1; sn <= 12; sn++) html += '<a href="#/kazanim/' + sn + '"><b>' + sn + '</b><small>sınıf</small></a>';
    html += '</div></div>';
    App.menu.forEach(function (bol, bi) {
      html += '<div><div class="bolum">' + esc(bol.ad) + '<a href="#/bolum/' + bi + '">Tümü</a></div><div class="kutular r' + (bi % 5) + '">';
      bol.ogeler.forEach(function (o) { html += ogeHtml(o, bi); });
      html += '</div></div>';
    });
    html += '</div>';

    $('#icerik').innerHTML = html;
    $('#ara').oninput = function () {
      var q = this.value.trim().toLocaleLowerCase('tr-TR');
      $('#anaIcerik').style.display = q ? 'none' : '';
      if (!q) { $('#araSonuc').innerHTML = ''; return; }
      var r = Sablonlar.liste.filter(function (s) {
        return (s.ad + ' ' + s.kat + ' ' + (s.acik || '')).toLocaleLowerCase('tr-TR').indexOf(q) >= 0;
      });
      $('#araSonuc').innerHTML = r.length ? '<div class="liste">' + r.map(function (s) {
        return '<a class="satir" href="#/form/' + s.id + '/yeni">' + ikon(s.kat) + '<span class="ad">' + esc(s.ad) + '<small>' + esc(s.kat) + '</small></span>' + CHEV + '</a>';
      }).join('') + '</div>' : '<p class="bos">Sonuç yok.</p>';
    };
  }

  function bolumEkrani(i) {
    var bol = App.menu[i]; if (!bol) return git('#/');
    ust(bol.ad);
    $('#icerik').innerHTML = '<div class="liste kademeli r' + (i % 5) + '">' + bol.ogeler.map(function (o) {
      var ic = '<span class="ik-kap">' + window.ikonSvg(o.ik || BOLUM_IK[i]) + '</span><span class="ad">' + esc(o.ad) + (o.alt ? '<small>' + esc(o.alt) + '</small>' : '') + '</span>';
      return o.git ? '<a class="satir" href="' + o.git + '">' + ic + CHEV + '</a>' : '<div class="satir pasif">' + ic + '<span class="rozet gri">Yakında</span></div>';
    }).join('') + '</div>';
  }

  function kategoriEkrani(k) {
    ust(k, true);
    $('#icerik').innerHTML = '<div class="liste kademeli">' + Sablonlar.liste.filter(function (s) { return s.kat === k; }).map(function (s) {
      return '<a class="satir" href="#/form/' + s.id + '/yeni">' + ikon(k) + '<span class="ad">' + esc(s.ad) + '</span>' + CHEV + '</a>';
    }).join('') + '</div>';
  }

  // ---------- Form ----------
  function varsayilan(alan, v) {
    var d = alan.v;
    if (typeof d === 'function') d = d(P, v);
    if (alan.tip === 'maddeler') return (d || []).map(function (m) { return { b: m.b, m: m.m }; });
    return d == null ? '' : d;
  }

  function formEkrani(id, belgeId, onJson) {
    var s = Sablonlar.bul(id);
    if (!s) return git('#/');
    var kayit = belgeId && belgeId !== 'yeni' ? BELGELER.filter(function (b) { return b.id === belgeId; })[0] : null;

    // Aynı formdan önizlemeye gidip geri gelindiyse değerleri koru
    if (!(durum.sablon === s && durum.belgeId === (kayit ? kayit.id : null) && durum.degerler && durum.devam)) {
      durum.sablon = s; durum.belgeId = kayit ? kayit.id : null; durum.kirli = {};
      var v = {};
      if (kayit) {
        v = JSON.parse(JSON.stringify(kayit.degerler));
        s.alanlar.forEach(function (a) { durum.kirli[a.k] = true; });
      } else {
        var on = {};
        try { on = onJson ? JSON.parse(onJson) : {}; } catch (e) { on = {}; }
        s.alanlar.forEach(function (a) { v[a.k] = on[a.k] != null ? on[a.k] : varsayilan(a, v); });
      }
      durum.degerler = v;
    }
    durum.devam = false;
    var v2 = durum.degerler;

    ust(s.ad, true);
    var html = (s.acik ? '<p class="acik">' + esc(s.acik) + '</p>' : '') + profilCipi() + '<form id="form" onsubmit="return false" class="kademeli">';
    s.alanlar.forEach(function (a) { html += alanHtml(a, v2[a.k]); });
    html += '</form><div class="altbar"><button class="ikincil" id="kaydetBtn">' + window.ikonSvg('kaydet', 'ui') + 'Kaydet</button>' +
      '<button class="birincil" id="onizleBtn">' + window.ikonSvg('indir', 'ui') + 'İndir</button></div>';
    $('#icerik').innerHTML = html;

    s.alanlar.forEach(function (a) { alanBagla(a); });
    $('#kaydetBtn').onclick = function () { kaydet(); bildir('Belgelerim’e kaydedildi'); };
    $('#onizleBtn').onclick = function () { kaydet(); git('#/onizle'); };
    otoBoyut();
  }

  // Profilden gelen sabit bilgiler formda sorulmaz, yalnızca özet gösterilir
  function profilCipi() {
    if (!profilTamam()) {
      return '<a class="bilgi-cip uyari" href="#/profil">' + window.ikonSvg('bilgi', 'ui') +
        '<span>Okul, il, ilçe ve müdür bilgisi eksik. Bir kez profile girersen tüm evraklara kendiliğinden yazılır.</span><b>Tamamla</b></a>';
    }
    return '<a class="bilgi-cip" href="#/profil">' + window.ikonSvg('okul', 'ui') + '<span><b>' + esc(P.okul) + '</b>' +
      esc(P.ilce + ' / ' + P.il + ' · Müdür: ' + P.mudur + ' · ' + P.ogretmen) + '</span><b>Düzenle</b></a>';
  }

  // Boş bırakılan tarih alanlarına bugünün tarihini yaz (isteğe bağlı tarihler hariç)
  function otoTarih(a) { return a.tip === 'tarih' && (a.k === 'tarih' || typeof a.v === 'function' || a.oto); }
  function tamamla(v, s) {
    var c = {}, bug = Y.bugun();
    Object.keys(v).forEach(function (k) { c[k] = v[k]; });
    ((s || durum.sablon).alanlar || []).forEach(function (a) { if (otoTarih(a) && !c[a.k]) c[a.k] = bug; });
    if (!c.tarih) c.tarih = bug;
    return c;
  }

  function sinifListesi() { return Y.siniflar(P); }

  function alanHtml(a, deger) {
    var id = 'f_' + a.k, h = '<div class="alan" data-k="' + a.k + '"><label for="' + id + '">' + esc(a.l) + '</label>';
    switch (a.tip) {
      case 'metin':
        h += '<textarea id="' + id + '" rows="3">' + esc(deger) + '</textarea>'; break;
      case 'tarih':
        h += '<input id="' + id + '" type="date" value="' + esc(deger) + '">' +
          (otoTarih(a) ? '<small class="not">Boş bırakırsan bugünün tarihi yazılır.</small>' : ''); break;
      case 'saat':
        h += '<input id="' + id + '" type="time" value="' + esc(deger) + '">'; break;
      case 'sayi':
        h += '<input id="' + id + '" type="number" inputmode="numeric" value="' + esc(deger) + '">'; break;
      case 'secim':
        if (typeof a.se === 'function') a = Object.assign({}, a, { se: a.se() });
        if (a.serbest) {
          h += '<input id="' + id + '" list="dl_' + a.k + '" value="' + esc(deger) + '" autocomplete="off"><datalist id="dl_' + a.k + '">' +
            a.se.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>';
        } else {
          h += '<select id="' + id + '">' + a.se.map(function (o) {
            return '<option' + (o === deger ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        break;
      case 'sinif':
        h += '<input id="' + id + '" list="dl_' + a.k + '" value="' + esc(deger) + '" placeholder="ör. 7/A"><datalist id="dl_' + a.k + '">' +
          sinifListesi().map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>';
        break;
      case 'maddeler':
        h += '<div class="maddeler" id="' + id + '"></div><div class="madde-btn"><button type="button" class="kucuk" data-ekle="' + a.k + '">+ Madde ekle</button>' +
          (a.bagli || typeof a.v === 'function' ? '<button type="button" class="kucuk" data-yenile="' + a.k + '">Hazır metni yeniden yükle</button>' : '') + '</div>';
        break;
      default:
        h += '<input id="' + id + '" type="text" value="' + esc(deger) + '">';
    }
    return h + '</div>';
  }

  function maddeCiz(a) {
    var kutu = $('#f_' + a.k), list = durum.degerler[a.k] || [];
    kutu.innerHTML = list.map(function (m, i) {
      return '<div class="madde"><div class="madde-ust"><span class="no">' + (i + 1) + '</span>' +
        '<input data-i="' + i + '" data-p="b" value="' + esc(m.b) + '" placeholder="' + esc(a.baslikEtiketi || 'Başlık') + '">' +
        '<button type="button" class="sil" data-sil="' + i + '" aria-label="Sil">&times;</button></div>' +
        '<textarea data-i="' + i + '" data-p="m" rows="2" placeholder="Açıklama">' + esc(m.m) + '</textarea></div>';
    }).join('');
    Array.prototype.forEach.call(kutu.querySelectorAll('[data-p]'), function (el) {
      el.oninput = function () {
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
  }

  function bagimlilariGuncelle(k) {
    durum.sablon.alanlar.forEach(function (b) {
      if (!b.bagli || b.bagli.indexOf(k) < 0 || durum.kirli[b.k]) return;
      durum.degerler[b.k] = varsayilan(b, durum.degerler);
      if (b.tip === 'maddeler') maddeCiz(b);
      else { var el = $('#f_' + b.k); if (el) { el.value = durum.degerler[b.k]; if (el.tagName === 'TEXTAREA') boyut(el); } }
    });
  }

  function boyut(el) { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }
  function otoBoyut(r) { Array.prototype.forEach.call((r || document).querySelectorAll('textarea'), boyut); }

  function belgeAdi(s, v) {
    var ek = v.ders && v.sinif && s.id === 'yillik-plan' ? v.ders + ' ' + v.sinif : (v.donem || v.sinif || v.kulup || v.ogrenci || '');
    return s.ad + (ek ? ' - ' + ek : '');
  }

  function kaydet() {
    var s = durum.sablon, v = durum.degerler, simdi = new Date().toISOString();
    if (durum.belgeId) {
      BELGELER.forEach(function (b) { if (b.id === durum.belgeId) { b.degerler = v; b.ad = belgeAdi(s, v); b.guncel = simdi; } });
    } else {
      durum.belgeId = 'b' + Date.now().toString(36);
      BELGELER.unshift({ id: durum.belgeId, sablon: s.id, ad: belgeAdi(s, v), olusma: simdi, guncel: simdi, degerler: v });
    }
    yaz('oe_belgeler', BELGELER);
  }

  // ---------- Önizleme ve çıktı ----------
  function bloklarHtml(bl) {
    return bl.map(function (b) {
      switch (b.t) {
        case 'baslik': return '<div class="b-baslik">' + esc(b.m).replace(/\n/g, '<br>') + '</div>';
        case 'bas2': return '<div class="b-bas2">' + esc(b.m) + '</div>';
        case 'p': return '<p class="b-p h-' + (b.h || 'j') + (b.ind ? ' ind' : '') + (b.b ? ' kalin' : '') + '">' + esc(b.m).replace(/\n/g, '<br>') + '</p>';
        case 'liste': return (b.m || []).map(function (s, i) { return '<p class="b-p h-j">' + (i + 1) + '. ' + esc(s) + '</p>'; }).join('');
        case 'bosluk': return '<div style="height:' + ((b.n || 1.5) * 0.6) + 'em"></div>';
        case 'tablo': return tabloHtml(b.s, b);
        case 'imza': return imzaHtml(b);
        default: return '';
      }
    }).join('');
  }
  function tabloHtml(rows, o) {
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var h = '<table class="b-tablo' + (o.cizgisiz ? ' cizgisiz' : '') + (o.ortala ? ' ortala' : '') + (o.sz && o.sz < 18 ? ' kucuk-yazi' : '') + '"><colgroup>';
    for (var i = 0; i < cols; i++) h += '<col style="width:' + ((o.g && o.g[i]) || (100 / cols)) + '%">';
    h += '</colgroup>';
    rows.forEach(function (r, ri) {
      var bas = o.bas && ri === 0;
      h += '<tr>';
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
    if (!durum.sablon) return git('#/');
    if (durum.sablon.hazirla && !durum.hazir) {
      ust('Önizleme', true);
      $('#icerik').innerHTML = '<p class="bos">Plan hazırlanıyor…</p>';
      durum.sablon.hazirla(durum.degerler, function () { durum.hazir = true; onizleEkrani(); durum.hazir = false; });
      return;
    }
    var dv = tamamla(durum.degerler);
    var bl = durum.sablon.olustur(dv, P);
    var yatay = bl.some(function (b) { return b.t === 'ayar' && b.yatay; });
    var ps = document.getElementById('sayfaYonu');
    if (!ps) { ps = document.createElement('style'); ps.id = 'sayfaYonu'; document.head.appendChild(ps); }
    ps.textContent = '@media print { @page { size: A4 ' + (yatay ? 'landscape' : 'portrait') + '; margin: ' + (yatay ? '1.2cm' : '2cm') + '; } }';
    ust('Önizleme', true);
    var B = function (id, ik, yazi, cls) { return '<button class="' + (cls || 'ikincil') + '" id="' + id + '">' + window.ikonSvg(ik, 'ui') + '<span>' + yazi + '</span></button>'; };
    $('#icerik').innerHTML =
      '<div class="onizle-ust">' + window.ikonSvg('goz', 'ui') + '<span><b>' + esc(belgeAdi(durum.sablon, dv)) + '</b>A4 ' + (yatay ? 'yatay' : 'dikey') + ' · ' + Y.tarih(dv.tarih) + '</span></div>' +
      '<div class="sayfa-kap" id="sayfaKap"><div id="sayfa" class="sayfa' + (yatay ? ' yatay-sayfa' : '') + '">' + bloklarHtml(bl) + '</div></div>' +
      '<p class="ipucu">Belge doğru görünüyorsa aşağıdan indir. PDF için yazdırma ekranında “PDF olarak kaydet”i seç. Word dosyası Word, WPS veya Google Dokümanlar ile düzenlenebilir.</p>' +
      '<div class="altbar cikti">' + B('duzenleBtn', 'duzenle', 'Düzenle') + B('pdfBtn', 'pdf', 'PDF indir', 'birincil') +
      B('wordKayBtn', 'word', 'Word indir', 'birincil') + B('wordPayBtn', 'paylas', 'Paylaş') + '</div>';

    olcekle();
    var docx = function () { return Docx.toBase64(Docx.make(bl)); };
    var MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    $('#pdfBtn').onclick = function () {
      if (A) A.printPdf(dosyaAdi('pdf').replace(/\.pdf$/, '')); else window.print();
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

  function olcekle() {
    var k = $('#sayfaKap'), s = $('#sayfa'); if (!k || !s) return;
    var o = Math.min(1, k.clientWidth / (s.classList.contains('yatay-sayfa') ? 1123 : 794));
    s.style.zoom = o;
  }
  window.addEventListener('resize', olcekle);

  function indir(ad, b64, mime) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([u], { type: mime }));
    a.download = ad; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- Belgelerim ----------
  function belgelerEkrani() {
    ust('Belgelerim');
    if (!BELGELER.length) {
      $('#icerik').innerHTML = '<div class="bos">' + window.ikonSvg('belgelerim', 'bos-ik') + '<p>Henüz kayıtlı belge yok.<br>Bir evrak hazırlayıp kaydettiğinde burada görünür.</p><a class="birincil dugme" href="#/">Evrak hazırla</a></div>';
      return;
    }
    $('#icerik').innerHTML = '<div class="liste kademeli">' + BELGELER.map(function (b) {
      var s = Sablonlar.bul(b.sablon);
      return '<div class="satir belge"><a class="ad" href="#/form/' + b.sablon + '/' + b.id + '">' + (s ? ikon(s.kat) : '') + '<span>' + esc(b.ad) +
        '<small>' + new Date(b.guncel).toLocaleDateString('tr-TR') + '</small></span></a>' +
        '<button class="ikon-btn" data-kopya="' + b.id + '" aria-label="Kopyala">' + window.ikonSvg('kopya', 'ui') + '</button><button class="ikon-btn tehlike" data-sil="' + b.id + '" aria-label="Sil">' + window.ikonSvg('sil', 'ui') + '</button></div>';
    }).join('') + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-sil]'), function (btn) {
      btn.onclick = function () {
        if (btn.getAttribute('data-onay') !== '1') { btn.setAttribute('data-onay', '1'); btn.classList.add('onay'); btn.innerHTML = 'Sil?'; return; }
        var id = btn.getAttribute('data-sil');
        BELGELER = BELGELER.filter(function (b) { return b.id !== id; }); yaz('oe_belgeler', BELGELER); belgelerEkrani();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kopya]'), function (btn) {
      btn.onclick = function () {
        var b = BELGELER.filter(function (x) { return x.id === btn.getAttribute('data-kopya'); })[0];
        var simdi = new Date().toISOString();
        var y = { id: 'b' + Date.now().toString(36), sablon: b.sablon, ad: b.ad + ' (kopya)', olusma: simdi, guncel: simdi, degerler: JSON.parse(JSON.stringify(b.degerler)) };
        BELGELER.unshift(y); yaz('oe_belgeler', BELGELER); belgelerEkrani(); bildir('Kopyalandı');
      };
    });
  }

  // ---------- Takvim ----------
  function takvimEkrani() {
    ust('Evrak Takvimi');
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
    { ad: 'Seni tanıyalım', ik: 'profil', alanlar: [
      { k: 'ogretmen', l: 'Ad Soyad', z: 1 },
      { k: 'brans', l: 'Branş', ph: 'ör. Matematik, Sınıf, Okul Öncesi', z: 1 },
      { k: 'unvan', l: 'Unvan (dilekçelerde branştan sonra yazılır)', ph: 'Öğretmeni' },
      { k: 'kademe', l: 'Kademe', se: ['Okul Öncesi', 'İlkokul', 'Ortaokul', 'Lise', 'Meslek Lisesi', 'Özel Eğitim', 'Rehberlik'] }] },
    { ad: 'Okulun', ik: 'okul', alanlar: [
      { k: 'okul', l: 'Okul adı', ph: 'ör. Atatürk Ortaokulu', z: 1 },
      { k: 'il', l: 'İl', z: 1, yarim: 1 },
      { k: 'ilce', l: 'İlçe', z: 1, yarim: 1 },
      { k: 'mudur', l: 'Okul müdürünün adı soyadı', z: 1 },
      { k: 'egitimYili', l: 'Eğitim-öğretim yılı', ph: '2026-2027' }] },
    { ad: 'Sınıfların ve zümren', ik: 'sinif', alanlar: [
      { k: 'siniflar', l: 'Girdiğin sınıflar', ph: '5/A, 6/B' },
      { k: 'rehberSinif', l: 'Rehber öğretmeni olduğun sınıf', ph: 'ör. 7/A' },
      { k: 'kulup', l: 'Danışmanı olduğun kulüp' },
      { k: 'zumre', l: 'Zümre öğretmenleri (her satıra "Ad Soyad - Branş Öğretmeni", ilk satır zümre başkanı)', metin: true }] },
    { ad: 'Dilekçe bilgileri', ik: 'kalem', alanlar: [
      { k: 'telefon', l: 'Telefon', tel: 1 },
      { k: 'adres', l: 'Adres', metin: true }] }
  ];
  var PROFIL_ALANLARI = [].concat.apply([], PROFIL_GRUPLARI.map(function (g) { return g.alanlar; }));

  function profilEkrani() {
    var ilk = !profilTamam();
    ust(ilk ? 'Hoş geldin' : 'Profil ve okul bilgileri');
    var html = '';
    if (ilk) {
      html += '<div class="hosgeldin"><div class="logo">' + window.ikonSvg('belgelerim', 'ui') + '</div><h2>Bilgilerini bir kez gir</h2>' +
        '<p>Okul, il, ilçe ve müdür adı her evraka kendiliğinden yazılır. Evrak hazırlarken yalnızca tarih, sınıf gibi değişen bilgileri sorarım.</p></div>';
    } else {
      html += '<p class="acik">Bu bilgiler yalnızca telefonunda saklanır ve evraklara otomatik yazılır.</p>';
    }
    html += '<form id="pform" onsubmit="return false" class="kademeli">';
    PROFIL_GRUPLARI.forEach(function (g) {
      html += '<div class="grup"><h3>' + window.ikonSvg(g.ik) + esc(g.ad) + '</h3><div class="grup-ic">';
      g.alanlar.forEach(function (a) {
        var v = P[a.k] || '';
        html += '<div class="alan' + (a.yarim ? ' yarim' : '') + '" data-k="' + a.k + '"><label for="p_' + a.k + '">' + esc(a.l) + (a.z ? ' <span class="zorunlu">*</span>' : '') + '</label>';
        if (a.se) html += '<select id="p_' + a.k + '"><option value="">Seç</option>' + a.se.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
        else if (a.metin) html += '<textarea id="p_' + a.k + '" rows="3">' + esc(v) + '</textarea>';
        else html += '<input id="p_' + a.k + '"' + (a.tel ? ' type="tel" inputmode="tel"' : '') + ' value="' + esc(v) + '" placeholder="' + esc(a.ph || '') + '">';
        html += '</div>';
      });
      html += '</div></div>';
    });
    html += '</form><button class="birincil genis" id="pKaydet">' + (ilk ? 'Kaydet ve başla' : 'Kaydet') + '</button>' +
      '<div class="bolum">Yedekleme</div><div class="kart"><span>Telefon değişirse veya uygulamayı silersen bilgilerin kaybolmaması için yedek al.</span>' +
      '<div class="yanyana"><button class="ikincil" id="yedekAl">Yedek al</button><label class="ikincil dugme">Yedeği yükle<input type="file" id="yedekYukle" accept="application/json,.json" hidden></label></div></div>' +
      '<p class="ipucu">Sürüm 1.1 · Kaynaklar: MEB 2026-2027 çalışma takvimi, TYMM çerçeve planları ve iş ve işlemler genelgesi. Evrakları okulunun uygulamasına göre kontrol et.</p>';
    $('#icerik').innerHTML = html;
    otoBoyut();
    $('#pKaydet').onclick = function () {
      PROFIL_ALANLARI.forEach(function (a) { P[a.k] = $('#p_' + a.k).value.trim(); });
      yaz('oe_profil', P);
      var eksik = PROFIL_ALANLARI.filter(function (a) { return a.z && !P[a.k]; });
      Array.prototype.forEach.call(document.querySelectorAll('#pform .alan'), function (el) {
        el.classList.toggle('hata', eksik.some(function (a) { return a.k === el.getAttribute('data-k'); }));
      });
      if (eksik.length) {
        bildir('Eksik: ' + eksik.map(function (a) { return a.l.split(' (')[0]; }).join(', '));
        $('#p_' + eksik[0].k).focus();
        return;
      }
      bildir('Kaydedildi. Bilgilerin evraklara otomatik yazılacak.');
      if (ilkKurulum || yigin.length < 2) { ilkKurulum = false; yigin = []; location.replace('#/'); } else history.back();
    };
    $('#yedekAl').onclick = function () {
      var veri = JSON.stringify({ surum: 1, profil: P, belgeler: BELGELER, takvim: OZEL, ayar: AYAR });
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
          if (!d.profil) throw new Error();
          P = d.profil; BELGELER = d.belgeler || []; OZEL = d.takvim || []; AYAR = d.ayar || AYAR;
          yaz('oe_profil', P); yaz('oe_belgeler', BELGELER); yaz('oe_takvim', OZEL); yaz('oe_ayar', AYAR);
          hatirlatmalariKur(); bildir('Yedek yüklendi'); profilEkrani();
        } catch (e) { bildir('Bu dosya geçerli bir yedek değil'); }
      };
      r.readAsText(f);
    };
  }

  // ---------- Modüllere açılan arayüz ----------
  var App = window.App = window.App || {};
  App.ekranlar = App.ekranlar || {};
  App.esc = esc; App.ust = ust; App.bildir = bildir; App.git = git; App.oku = oku; App.yaz = yaz;
  App.ikon = ikon; App.CHEV = CHEV; App.profil = function () { return P; }; App.indir = indir;
  App.belgeler = function () { return BELGELER; };
  App.onizle = function (ad, bloklar, tarihStr) {
    durum.sablon = { id: '_ozel', ad: ad, alanlar: [], olustur: function () { return bloklar; } };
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
