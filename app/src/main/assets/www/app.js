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
  function profilTamam() { return !!(P.okul && P.ogretmen && P.brans); }

  // ---------- İkonlar ----------
  var IK = {
    'Toplantılar': '<path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/>',
    'Görüşme Formları': '<path d="M4 4h16v11H7l-3 3zM7 8h10v1.6H7zm0 3h7v1.6H7z"/>',
    'Sınıf Rehberliği': '<path d="M12 2a5 5 0 0 1 5 5c0 3.5-5 9-5 9s-5-5.5-5-9a5 5 0 0 1 5-5zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 20h16v2H4z"/>',
    'Kulüp Evrakları': '<path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.6 6.5 19.5l1-6.3L3 8.9 9 8z"/>',
    'Maarif Evrakları': '<path d="M12 3L1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z"/>',
    'Planlar': '<path d="M7 2h2v2h6V2h2v2h3v18H4V4h3zm-1 8v10h12V10zm2 2h5v5H8z"/>',
    'Evraklar': '<path d="M4 4h7l2 2h7v14H4z"/>',
    'Sınıf İşlemleri': '<path d="M3 4h18v12H3zm2 2v8h14V6zM8 18h8v2H8z"/>',
    'Takvim ve Diğer': '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 5v5.4l4 2.4-1 1.6-5-3V7z"/>',
    'Dilekçeler': '<path d="M6 2h9l5 5v15H6zM14 3v5h5M8 12h10v1.6H8zm0 3h10v1.6H8zm0 3h6v1.6H8z"/>'
  };
  function ikon(k) { return '<svg viewBox="0 0 24 24" class="ik">' + (IK[k] || IK['Dilekçeler']) + '</svg>'; }
  var CHEV = '<svg viewBox="0 0 24 24" class="chev"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  // ---------- Yönlendirme ----------
  var durum = { sablon: null, degerler: null, kirli: {}, belgeId: null };

  function git(h) { if (location.hash === h) ciz(); else location.hash = h; }
  window.onAndroidBack = function () {
    var h = location.hash || '#/';
    if (h === '#/' || h === '#') return false;
    history.back();
    return true;
  };
  window.addEventListener('hashchange', ciz);

  function ciz() {
    var h = (location.hash || '#/').slice(1);
    var parca = h.split('/').filter(Boolean).map(decodeURIComponent);
    var ekran = parca[0] || '';
    window.scrollTo(0, 0);
    var ic = document.getElementById('icerik');
    ic.classList.remove('giris'); void ic.offsetWidth; ic.classList.add('giris');
    document.body.classList.toggle('onizleme-modu', ekran === 'onizle');
    navIsaretle(ekran);
    if (ekran === 'form') return formEkrani(parca[1], parca[2], parca[3]);
    if (ekran === 'onizle') return onizleEkrani();
    if (ekran === 'belgeler') return belgelerEkrani();
    if (ekran === 'takvim') return takvimEkrani();
    if (ekran === 'profil') return profilEkrani();
    if (ekran === 'kategori') return kategoriEkrani(parca[1]);
    if (App.ekranlar[ekran]) return App.ekranlar[ekran](parca);
    return anaEkran();
  }

  function navIsaretle(e) {
    var map = { belgeler: 'belgeler', takvim: 'takvim', profil: 'profil' };
    Array.prototype.forEach.call(document.querySelectorAll('#nav a'), function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-n') === (map[e] || 'ana'));
    });
  }

  function ust(baslik, geri) {
    document.body.classList.toggle('ana', !geri);
    $('#ust').innerHTML = (geri ? '<button class="geri" id="geriBtn" aria-label="Geri">&#8592;</button>' : '') +
      '<h1>' + esc(baslik) + '</h1>';
    if (geri) $('#geriBtn').onclick = function () { history.back(); };
  }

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

  function anaEkran() {
    ust('Öğretmen Evrak');
    var html = '<div class="ara"><svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5 5-1.4 1.4-5-5A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>' +
      '<input id="ara" type="search" placeholder="Evrak ara (ör. zümre, izin, kulüp)"></div><div id="araSonuc"></div><div id="anaIcerik">';

    if (!profilTamam()) {
      html += '<a class="kart uyari" href="#/profil"><b>Önce profilini doldur</b><span>Okul, ad soyad ve branşını bir kez gir; tüm evraklara otomatik yazılsın.</span></a>';
    } else {
      html += '<div class="selam">Merhaba ' + esc(P.ogretmen.split(' ')[0]) + ' · ' + esc(P.brans) + (P.kademe ? ' · ' + esc(P.kademe) : '') + '</div>';
    }

    var y = yaklasanlar(3);
    if (y.length) {
      html += '<div class="bolum">YAKLAŞAN EVRAKLAR</div><div class="liste">';
      y.forEach(function (o) {
        var l = olayLink(o);
        html += '<a class="satir" ' + (l ? 'href="' + l + '"' : 'href="#/takvim"') + '><span class="rozet">' + kalanGun(o.d) + '</span><span class="ad">' + esc(o.ad) + '<small>' + Y.tarih(o.d) + '</small></span>' + CHEV + '</a>';
      });
      html += '</div>';
    }

    html += '<div class="bolum">SINIFINI SEÇ</div><div class="sinif-serit">';
    for (var sn = 1; sn <= 12; sn++) html += '<a href="#/kazanim/' + sn + '"><b>' + sn + '</b><small>sınıf</small></a>';
    html += '</div>';
    App.menu.forEach(function (bol, bi) {
      html += '<div class="bolum">' + esc(bol.ad.toLocaleUpperCase('tr-TR')) + '</div><div class="kutular renk' + (bi % 5) + '">';
      bol.ogeler.forEach(function (o) {
        var yakinda = !o.git;
        html += (yakinda ? '<div class="kutu pasif">' : '<a class="kutu" href="' + o.git + '">') + ikon(bol.ad) +
          '<span class="kad">' + esc(o.ad) + '</span>' + (yakinda ? '<span class="rozet gri">Yakında</span></div>' : '</a>');
      });
      html += '</div>';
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

  function kategoriEkrani(k) {
    ust(k, true);
    $('#icerik').innerHTML = '<div class="liste">' + Sablonlar.liste.filter(function (s) { return s.kat === k; }).map(function (s) {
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
    var html = (s.acik ? '<p class="acik">' + esc(s.acik) + '</p>' : '') + '<form id="form" onsubmit="return false">';
    s.alanlar.forEach(function (a) { html += alanHtml(a, v2[a.k]); });
    html += '</form><div class="altbar"><button class="ikincil" id="kaydetBtn">Kaydet</button><button class="birincil" id="onizleBtn">Önizle ve İndir</button></div>';
    $('#icerik').innerHTML = html;

    s.alanlar.forEach(function (a) { alanBagla(a); });
    $('#kaydetBtn').onclick = function () { kaydet(); bildir('Belgelerim’e kaydedildi'); };
    $('#onizleBtn').onclick = function () { kaydet(); git('#/onizle'); };
    otoBoyut();
  }

  function sinifListesi() { return Y.siniflar(P); }

  function alanHtml(a, deger) {
    var id = 'f_' + a.k, h = '<div class="alan" data-k="' + a.k + '"><label for="' + id + '">' + esc(a.l) + '</label>';
    switch (a.tip) {
      case 'metin':
        h += '<textarea id="' + id + '" rows="3">' + esc(deger) + '</textarea>'; break;
      case 'tarih':
        h += '<input id="' + id + '" type="date" value="' + esc(deger) + '">'; break;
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
    var s = durum.sablon, v = durum.degerler;
    return (belgeAdi(s, v) + ' ' + Y.tarih(v.tarih || Y.bugun())).replace(/[\\/:*?"<>|]/g, '-') + '.' + uzanti;
  }

  function onizleEkrani() {
    if (!durum.sablon) return git('#/');
    if (durum.sablon.hazirla && !durum.hazir) {
      ust('Önizleme', true);
      $('#icerik').innerHTML = '<p class="bos">Plan hazırlanıyor…</p>';
      durum.sablon.hazirla(durum.degerler, function () { durum.hazir = true; onizleEkrani(); durum.hazir = false; });
      return;
    }
    var bl = durum.sablon.olustur(durum.degerler, P);
    var yatay = bl.some(function (b) { return b.t === 'ayar' && b.yatay; });
    var ps = document.getElementById('sayfaYonu');
    if (!ps) { ps = document.createElement('style'); ps.id = 'sayfaYonu'; document.head.appendChild(ps); }
    ps.textContent = '@media print { @page { size: A4 ' + (yatay ? 'landscape' : 'portrait') + '; margin: ' + (yatay ? '1.2cm' : '2cm') + '; } }';
    ust('Önizleme', true);
    $('#icerik').innerHTML =
      '<div class="cikti-btn">' +
      '<button class="birincil" id="pdfBtn">PDF</button>' +
      '<button class="birincil" id="wordAcBtn">Word’de aç</button>' +
      '<button class="ikincil" id="wordPayBtn">Paylaş</button>' +
      '<button class="ikincil" id="wordKayBtn">İndir</button>' +
      '</div>' +
      '<p class="ipucu">PDF: yazdırma ekranında yazıcı olarak “PDF olarak kaydet”i seç. Word dosyası Word, WPS veya Google Dokümanlar ile açılır ve düzenlenebilir.</p>' +
      '<div class="sayfa-kap" id="sayfaKap"><div id="sayfa" class="sayfa' + (yatay ? ' yatay-sayfa' : '') + '">' + bloklarHtml(bl) + '</div></div>' +
      '<div class="altbar"><button class="ikincil" id="duzenleBtn">Düzenle</button></div>';

    olcekle();
    var docx = function () { return Docx.toBase64(Docx.make(bl)); };
    var MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    $('#pdfBtn').onclick = function () {
      if (A) A.printPdf(dosyaAdi('pdf').replace(/\.pdf$/, '')); else window.print();
    };
    $('#wordAcBtn').onclick = function () { if (A) A.openFile(dosyaAdi('docx'), docx(), MIME); else indir(dosyaAdi('docx'), docx(), MIME); };
    $('#wordPayBtn').onclick = function () { if (A) A.shareFile(dosyaAdi('docx'), docx(), MIME); else indir(dosyaAdi('docx'), docx(), MIME); };
    $('#wordKayBtn').onclick = function () { if (A) A.saveFile(dosyaAdi('docx'), docx(), MIME); else indir(dosyaAdi('docx'), docx(), MIME); };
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
      $('#icerik').innerHTML = '<p class="bos">Henüz kayıtlı belge yok. Ana sayfadan bir evrak seçip doldurduğunda burada görünür.</p>';
      return;
    }
    $('#icerik').innerHTML = '<div class="liste">' + BELGELER.map(function (b) {
      var s = Sablonlar.bul(b.sablon);
      return '<div class="satir belge"><a class="ad" href="#/form/' + b.sablon + '/' + b.id + '">' + (s ? ikon(s.kat) : '') + '<span>' + esc(b.ad) +
        '<small>' + new Date(b.guncel).toLocaleDateString('tr-TR') + '</small></span></a>' +
        '<button class="kucuk" data-kopya="' + b.id + '">Kopyala</button><button class="kucuk tehlike" data-sil="' + b.id + '">Sil</button></div>';
    }).join('') + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-sil]'), function (btn) {
      btn.onclick = function () {
        if (btn.getAttribute('data-onay') !== '1') { btn.setAttribute('data-onay', '1'); btn.textContent = 'Emin misin?'; return; }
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
    var html = '<label class="anahtar"><input type="checkbox" id="hat"' + (AYAR.hatirlatma ? ' checked' : '') + '> Bildirimle hatırlat (2 gün önce ve aynı gün, 09:00)</label>' +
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
  var PROFIL_ALANLARI = [
    { k: 'ogretmen', l: 'Ad Soyad' },
    { k: 'brans', l: 'Branş (ör. Matematik, Sınıf, Okul Öncesi)' },
    { k: 'unvan', l: 'Unvan (dilekçelerde branştan sonra yazılır)', ph: 'Öğretmeni' },
    { k: 'kademe', l: 'Kademe', se: ['Okul Öncesi', 'İlkokul', 'Ortaokul', 'Lise', 'Meslek Lisesi', 'Özel Eğitim', 'Rehberlik'] },
    { k: 'okul', l: 'Okul adı (ör. Atatürk Ortaokulu)' },
    { k: 'il', l: 'İl' },
    { k: 'ilce', l: 'İlçe' },
    { k: 'mudur', l: 'Okul müdürü adı soyadı' },
    { k: 'egitimYili', l: 'Eğitim-öğretim yılı', ph: '2026-2027' },
    { k: 'siniflar', l: 'Girdiğin sınıflar (virgülle: 5/A, 6/B)' },
    { k: 'rehberSinif', l: 'Rehber öğretmeni olduğun sınıf' },
    { k: 'kulup', l: 'Danışmanı olduğun kulüp' },
    { k: 'zumre', l: 'Zümre öğretmenleri (her satıra "Ad Soyad - Branş Öğretmeni"; ilk satır zümre başkanı)', metin: true },
    { k: 'telefon', l: 'Telefon (dilekçeler için)' },
    { k: 'adres', l: 'Adres (dilekçeler için)', metin: true }
  ];

  function profilEkrani() {
    ust('Profil ve Ayarlar');
    var html = '<p class="acik">Bu bilgiler yalnızca telefonunda saklanır ve evraklara otomatik yazılır.</p><form id="pform" onsubmit="return false">';
    PROFIL_ALANLARI.forEach(function (a) {
      var v = P[a.k] || '';
      html += '<div class="alan"><label for="p_' + a.k + '">' + esc(a.l) + '</label>';
      if (a.se) html += '<select id="p_' + a.k + '"><option value="">Seç</option>' + a.se.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
      else if (a.metin) html += '<textarea id="p_' + a.k + '" rows="3">' + esc(v) + '</textarea>';
      else html += '<input id="p_' + a.k + '" value="' + esc(v) + '" placeholder="' + esc(a.ph || '') + '">';
      html += '</div>';
    });
    html += '</form><button class="birincil genis" id="pKaydet">Kaydet</button>' +
      '<div class="bolum">YEDEKLEME</div><div class="kart"><span>Telefon değişirse veya uygulamayı silersen bilgilerin kaybolmaması için yedek al.</span>' +
      '<div class="yanyana"><button class="ikincil" id="yedekAl">Yedek al</button><label class="ikincil dugme">Yedeği yükle<input type="file" id="yedekYukle" accept="application/json,.json" hidden></label></div></div>' +
      '<p class="ipucu">Sürüm 1.0 · Kaynaklar: MEB 2026-2027 çalışma takvimi ve iş ve işlemler genelgesi. Evrakları okulunun uygulamasına göre kontrol et.</p>';
    $('#icerik').innerHTML = html;
    otoBoyut();
    $('#pKaydet').onclick = function () {
      PROFIL_ALANLARI.forEach(function (a) { P[a.k] = $('#p_' + a.k).value.trim(); });
      yaz('oe_profil', P); bildir('Profil kaydedildi'); git('#/');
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
  ciz();
})();
