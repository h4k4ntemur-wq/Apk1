/* 3D karakter: Meshy ile üretilmiş GLB modeli çekmecenin üstünde canlandırır.
   three.js yalnızca 3D karakter seçildiğinde yüklenir (uc/uc3.js).
   Model iskeletsiz gelir; yüklenince basit bir insan iskeleti (kalça, bel, göğüs, baş, iki bacak, bir kol)
   kurulur ve her köşe noktası yakın kemiklere ağırlıklandırılır. Böylece oturur, ayaklarını menüye
   sarkıtıp sallar, başını çevirir, elini kaldırır. Ölçüler modelin kendi biçiminden hesaplanır. */
(function () {
  var ucSoz = null, modeller = {}, etkin = null;
  function ucYukle() {
    if (window.UC && window.UC.SkinnedMesh) return Promise.resolve(window.UC);
    if (ucSoz) return ucSoz;
    ucSoz = new Promise(function (coz, red) {
      var s = document.createElement('script'); s.src = 'uc/uc3.js';
      s.onload = function () { window.UC && window.UC.SkinnedMesh ? coz(window.UC) : red(new Error('uc')); };
      s.onerror = function () { ucSoz = null; red(new Error('uc')); };
      document.head.appendChild(s);
    });
    return ucSoz;
  }
  function webglVar() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // GLB'yi yükle, boyu 1 birim olacak, ayakları y=0'da kalacak şekilde ölçekle ve iskelet kur
  function modelYukle(U, ayar) {
    var yol = ayar.yol;
    if (!modeller[yol]) modeller[yol] = new Promise(function (coz, red) {
      new U.GLTFLoader().load(yol, function (g) {
        try { coz(iskeletKur(U, g.scene, ayar)); } catch (e) { red(e); }
      }, null, function (e) { delete modeller[yol]; red(e); });
    }).catch(function (e) { delete modeller[yol]; throw e; });
    return modeller[yol];
  }
  // ayar: modelin oranları, boyun yüzdesi olarak (kalca, diz, boyun); kol: elini kaldırabilen bir kolu var mı
  function iskeletKur(U, kok, ayar) {
    var kaynak = null;
    kok.updateMatrixWorld(true);
    kok.traverse(function (o) { if (o.isMesh && !kaynak) kaynak = o; });
    var geo = kaynak.geometry.clone(); geo.applyMatrix4(kaynak.matrixWorld);
    geo.computeBoundingBox();
    var bb = geo.boundingBox, boy = bb.max.y - bb.min.y, ox = (bb.min.x + bb.max.x) / 2, oz = (bb.min.z + bb.max.z) / 2;
    var p = geo.attributes.position, n = p.count, i, x, y, z;
    for (i = 0; i < n; i++) p.setXYZ(i, (p.getX(i) - ox) / boy, (p.getY(i) - bb.min.y) / boy, (p.getZ(i) - oz) / boy);
    p.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();

    // Bacakların ayrıldığı x: ayak bileği yüksekliğinde köşelerin x'leri arasındaki en büyük boşluk
    var xs = [];
    for (i = 0; i < n; i++) { y = p.getY(i); if (y > .06 && y < .2) xs.push(p.getX(i)); }
    xs.sort(function (a, b) { return a - b; });
    var ayir = 0, enb = 0;
    for (i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > enb) { enb = xs[i] - xs[i - 1]; ayir = (xs[i] + xs[i - 1]) / 2; }
    // Her bacağın kalça ve diz noktası: o yükseklikteki köşelerin ortalaması
    function ort(y1, y2, sol) {
      var sx = 0, sz = 0, c = 0;
      for (var k = 0; k < n; k++) { var yy = p.getY(k), xx = p.getX(k); if (yy > y1 && yy < y2 && (xx < ayir) === sol) { sx += xx; sz += p.getZ(k); c++; } }
      return c ? [sx / c, sz / c] : [sol ? -.06 : .06, 0];
    }
    var KALCA = ayar.kalca || .47, DIZ = ayar.diz || .27, BOYUN = ayar.boyun || .8;
    var BEL = KALCA + (BOYUN - KALCA) * .4, OMUZ = KALCA + (BOYUN - KALCA) * .76;
    var dzA = ort(.08, .2, true), dzB = ort(.08, .2, false);
    // Kol: omuz hizasında gövdeden en çok taşan taraf, yani eli yukarıda tutan kol (bu modelde şişeli el)
    var solUc = 0, sagUc = 0;
    for (i = 0; i < n; i++) { y = p.getY(i); if (y > .72 && y < .79) { x = p.getX(i); if (x < solUc) solUc = x; if (x > sagUc) sagUc = x; } }
    var kolTaraf = -solUc > sagUc ? -1 : 1, govdeEn = .11;

    var kemikler = [], ad = {};
    function kemik(isim, ebeveyn, w) {
      var b = new U.Bone(); b.name = isim; b.userData.w = w;
      var e = ebeveyn ? ad[ebeveyn] : null;
      if (e) { b.position.set(w[0] - e.userData.w[0], w[1] - e.userData.w[1], w[2] - e.userData.w[2]); e.add(b); }
      else b.position.set(w[0], w[1], w[2]);
      ad[isim] = b; kemikler.push(b); return b;
    }
    kemik('kok', null, [0, 0, 0]);
    kemik('kalca', 'kok', [0, KALCA, 0]);
    kemik('bel', 'kalca', [0, BEL, 0]);
    kemik('gogus', 'bel', [0, OMUZ - .02, 0]);
    kemik('bas', 'gogus', [ayar.basX || 0, BOYUN, -.01]);
    kemik('kol', 'gogus', [kolTaraf * .13, OMUZ, 0]);
    kemik('uylukA', 'kalca', [dzA[0], KALCA, dzA[1]]);
    kemik('bacakA', 'uylukA', [dzA[0], DIZ, dzA[1]]);
    kemik('uylukB', 'kalca', [dzB[0], KALCA, dzB[1]]);
    kemik('bacakB', 'uylukB', [dzB[0], DIZ, dzB[1]]);
    var I = {}; kemikler.forEach(function (b, k) { I[b.name] = k; });

    var idx = new Uint16Array(n * 4), agr = new Float32Array(n * 4);
    for (i = 0; i < n; i++) {
      x = p.getX(i); y = p.getY(i); z = p.getZ(i);
      var w = {};
      // Gövde zinciri
      var tKalca = ss(KALCA - .05, KALCA + .03, y), tBel = ss(BEL - .08, BEL, y), tGogus = ss(OMUZ - .1, OMUZ - .02, y), tBas = ss(BOYUN - .025, BOYUN + .015, y);
      var ust = tKalca;
      w.kalca = ust * (1 - tBel);
      w.bel = ust * tBel * (1 - tGogus);
      w.gogus = ust * tBel * tGogus * (1 - tBas);
      w.bas = ust * tBel * tGogus * tBas;
      // Bacaklar: kalçanın altı, ayrım çizgisine yakın yerler (önlüğün ortası) iki bacağa paylaştırılır
      var alt = 1 - ust;
      var tA = 1 - ss(ayir - .015, ayir + .015, x);
      var tDiz = 1 - ss(DIZ - .03, DIZ + .03, y);
      w.uylukA = alt * tA * (1 - tDiz); w.bacakA = alt * tA * tDiz;
      w.uylukB = alt * (1 - tA) * (1 - tDiz); w.bacakB = alt * (1 - tA) * tDiz;
      // Kol: gövdenin dışında kalan, bel ile boyun arasındaki kısım
      var dis = kolTaraf < 0 ? ss(-govdeEn + .005, -govdeEn - .025, x) : ss(govdeEn - .005, govdeEn + .025, x);
      var tKol = ayar.kol === false ? 0 : dis * ss(.46, .52, y) * (1 - ss(BOYUN - .02, BOYUN + .01, y));
      if (tKol > 0) { for (var a in w) w[a] *= (1 - tKol); w.kol = tKol; }
      // Hayvan (ör. kedi): insan iskeleti uymaz, yalnızca gövde ve baş ayrı oynar
      if (ayar.hayvan) w = { kalca: 1 - tBas, bas: tBas };
      var liste = Object.keys(w).map(function (a) { return [I[a], w[a]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
      var top = liste.reduce(function (s, e) { return s + e[1]; }, 0) || 1;
      for (var k = 0; k < 4; k++) { var e = liste[k] || [0, 0]; idx[i * 4 + k] = e[0]; agr[i * 4 + k] = e[1] / top; }
    }
    geo.setAttribute('skinIndex', new U.Uint16BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new U.Float32BufferAttribute(agr, 4));
    var m = new U.SkinnedMesh(geo, kaynak.material);
    m.frustumCulled = false;
    m.add(kemikler[0]);
    m.bind(new U.Skeleton(kemikler));
    return { mesh: m, k: ad, kolTaraf: kolTaraf, kol: ayar.kol !== false, olcek: ayar.olcek || 1, kalca: KALCA };
  }

  function kapat() {
    if (!etkin) return;
    etkin.bitti = true; cancelAnimationFrame(etkin.raf);
    try { etkin.r.dispose(); if (etkin.r.forceContextLoss) etkin.r.forceContextLoss(); } catch (e) { }
    if (etkin.cv && etkin.cv.parentNode) etkin.cv.parentNode.removeChild(etkin.cv);
    if (etkin.kap) { etkin.kap.classList.remove('k3d-hazir'); var u = etkin.kap.closest('.cek-ust'); if (u) u.classList.remove('k3d-ust'); }
    etkin = null;
  }

  // Duruş, menü her açıldığında rastgele seçilir ve o açılış boyunca değişmez:
  // otururken kalça başlık çizgisindedir, uyluklar öne uzanır, baldırlar menünün üstüne sarkıp sallanır.
  // Duruşun içinde küçük hareketler (bakma, şişeyi kaldırma, onaylama) rastgele sırayla ve aralıkla gelir.
  var HAREKETLER = [['bak', 2.6], ['el', 2.4], ['onay', 1.6]];
  function rastgeleHareket(onceki, kolVar, ozel) {
    var secenek = HAREKETLER.filter(function (h) { return h[0] !== onceki && (kolVar || h[0] !== 'el'); });
    if (ozel && OZEL[ozel] && Math.random() < .4) return ['ozel', OZEL[ozel].s];
    if (Math.random() < .3) return ['dur', 1.5 + Math.random() * 2.5];
    return secenek[Math.floor(Math.random() * secenek.length)];
  }
  // Her karakterin kendine özgü hareketi (ayar.ozel). y: hareketin başından beri geçen süre, o: oturma (0..1).
  // Dönen değerler duruşa eklenir: kokY (zıplama), kalcaZ, belX, gogusY (omuz kaldırma), basX/basY/basZ, kol/kolZ, baldir (otururken bacak).
  var OZEL = {
    // Deney şişesini havaya kaldırıp çalkalar, başını kaldırıp ona bakar
    sise: { s: 3.2, f: function (y, o, kt) { return { kol: 1.5, kolZ: .12 * Math.sin(y * 14), basY: kt * .42, basX: -.18, belX: -.04 }; } },
    // Elindeki kitaba/dosyaya eğilip satırları okur
    kitap: { s: 3.4, f: function (y) { return { basX: .38, basY: .14 * Math.sin(y * 3.2) - .12, belX: .06 }; } },
    // Omuz silker: "bilmem ki"
    omuz: { s: 1.8, f: function (y) { var u = Math.max(0, Math.sin(y * Math.PI * 2 / 1.8 * 2)); return { gogusY: .018 * u, basZ: .16 * u, basX: -.05 * u }; } },
    // Topuklarında sallanır; otururken iki bacağını birden sallar
    topuk: { s: 2.2, f: function (y, o) { var d = Math.sin(y * 5.7); return o > .5 ? { baldir: -.45 * Math.max(0, d) } : { kokY: .014 * Math.max(0, d), belX: -.05 * d }; } },
    // Küçük bir selam: öne eğilip doğrulur
    egil: { s: 2, f: function (y) { var u = Math.sin(Math.min(1, y / 2) * Math.PI); return { belX: .32 * u, basX: .18 * u }; } },
    // Sevinçle zıplar
    zipla: { s: 1.5, f: function (y, o) { var u = Math.abs(Math.sin(y * Math.PI * 2 / 1.5 * 1.5)); return o > .5 ? { gogusY: .02 * u, baldir: -.3 * u } : { kokY: .07 * u, basX: -.08 * u }; } },
    // Kedi: başını yana yatırıp merakla bakar, gerinir
    kedi: { s: 3, f: function (y) { var u = Math.sin(Math.min(1, y / 3) * Math.PI); return { basZ: .38 * Math.sin(y * 2.1) * u, basX: -.1 * u, kalcaZ: .05 * Math.sin(y * 2.1) * u }; } },
    // Kahkaha atar: göğsü sarsılır, başı geriye gider
    gul: { s: 2, f: function (y) { var u = Math.sin(Math.min(1, y / 2) * Math.PI); return { gogusY: .008 * Math.abs(Math.sin(y * 16)) * u, basX: -.22 * u, belX: -.06 * u }; } },
    // Kalçasını sağa sola oynatarak küçük bir dans
    dans: { s: 2.6, f: function (y) { var d = Math.sin(y * 6); return { kalcaZ: .09 * d, basZ: -.12 * d, kokY: .01 * Math.abs(d), basY: .15 * Math.sin(y * 3) }; } },
    // Kafasında bir şarkıyla başını ritimle sallar
    ritim: { s: 2.6, f: function (y) { return { basX: .14 * Math.max(0, Math.sin(y * 9)), basZ: .06 * Math.sin(y * 4.5), gogusY: .004 * Math.abs(Math.sin(y * 9)) }; } },
    // Esneyip gerinir
    esne: { s: 2.8, f: function (y) { var u = Math.sin(Math.min(1, y / 2.8) * Math.PI); return { belX: -.16 * u, basX: -.3 * u, gogusY: .015 * u }; } }
  };
  function ac(kap, ayar) {
    kapat();
    if (typeof ayar === 'string') ayar = { yol: ayar };
    if (!kap || !ayar || !ayar.yol || !webglVar()) return Promise.resolve(false);
    var durum = { bitti: false, kap: kap }; etkin = durum;
    return ucYukle().then(function (U) { return modelYukle(U, ayar).then(function (md) { return [U, md]; }); }).then(function (x) {
      if (durum.bitti) return false;
      var U = x[0], md = x[1], K = md.k;
      var ust = kap.closest('.cek-ust'); if (ust) ust.classList.add('k3d-ust');
      kap.classList.add('k3d-hazir');
      var altPay = +(kap.getAttribute('data-alt') || 60), en = 0, boy = 0;
      var r = new U.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.outputColorSpace = U.SRGBColorSpace;
      var cv = r.domElement; cv.className = 'kr-3d';
      var sahne = new U.Scene();
      sahne.add(new U.HemisphereLight(0xffffff, 0x8a8f9c, 2.2));
      var gun = new U.DirectionalLight(0xffffff, 1.6); gun.position.set(1.5, 3, 4); sahne.add(gun);
      var sar = new U.Group(); sar.add(md.mesh); sahne.add(sar); sar.scale.setScalar(md.olcek);
      // Kamera: y=0 (ayakların bastığı yer) başlığın alt çizgisine denk gelir, altında menüye sarkacak yer kalır.
      // Kutu çekmece açılırken son ölçüsüne geç gelebilir; ölçü her karede denetlenir, değişince yeniden kurulur.
      var fov = 26, kam = new U.PerspectiveCamera(fov, 1, .1, 50);
      function boyutla() {
        var e = kap.clientWidth || 120, b = kap.clientHeight || 220;
        if (e === en && b === boy) return false;
        en = e; boy = b; r.setSize(en, boy);
        var birim = Math.min((boy - altPay) * .86, 150), yukseklik = boy / birim;
        var merkez = -altPay / birim + yukseklik / 2, mesafe = yukseklik / (2 * Math.tan(fov * Math.PI / 360));
        kam.aspect = en / boy; kam.updateProjectionMatrix();
        kam.position.set(0, merkez, mesafe); kam.lookAt(0, merkez, 0);
        return true;
      }
      boyutla();
      durum.r = r; durum.cv = cv;
      kap.appendChild(cv);
      // Bağlam kaybolursa (telefon belleği boşaltınca) karakter silinmesin, küçük resme dön
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (etkin === durum) kapat(); });
      var azHareket = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // otur: false olan modeller (ör. bacak bacak üstüne atmış duranlar) hep ayakta kalır
      var oturuyor = ayar.otur === false ? false : window.__k3dOtur != null ? !!window.__k3dOtur : Math.random() < .5;
      var s = { otur: oturuyor ? 1 : 0, basY: 0, basX: 0, kol: 0, govdeY: oturuyor ? -.75 : -.25 }, h = Object.assign({}, s);
      var cur = ['dur', 1 + Math.random() * 2], ilkOzel = !!ayar.ozel, adimBas = performance.now(), onceki = performance.now(), t0 = onceki;
      var salHiz = 2.6 + Math.random() * 1.2;
      function kare(simdi) {
        if (durum.bitti) return;
        var dt = Math.min(.05, (simdi - onceki) / 1000); onceki = simdi;
        var t = (simdi - t0) / 1000;
        var zorla = window.__k3dDurum;
        if (zorla !== durum.sonZorla) { durum.sonZorla = zorla; adimBas = simdi; }
        // Menü açıldıktan kısa süre sonra önce karakterin kendi hareketi gelir, sonra hareketler rastgele sıralanır
        if (!zorla && (simdi - adimBas) / 1000 > cur[1]) { cur = cur[0] !== 'dur' ? ['dur', 1.5 + Math.random() * 3] : ilkOzel ? ['ozel', OZEL[ayar.ozel].s] : rastgeleHareket('dur', md.kol, ayar.ozel); ilkOzel = false; adimBas = simdi; }
        var ad = zorla || cur[0], yer = (simdi - adimBas) / 1000;
        // Hedefler
        h.kol = ad === 'el' ? 1 : 0;
        h.basY = ad === 'bak' ? Math.sin(yer * 2.4) * .55 : (oturuyor ? Math.sin(t * .9) * .3 : Math.sin(t * .6) * .12);
        h.basX = ad === 'onay' ? Math.max(0, Math.sin(yer * 7)) * .22 : (ad === 'el' ? .08 : 0);
        var a = 1 - Math.exp(-dt * 4.2);
        for (var k in h) s[k] += (h[k] - s[k]) * a;
        var o = s.otur, nefes = Math.sin(t * 2.1);
        // Özel hareket: başta ve sonda yumuşakça girip çıkar
        var E = {}, oz = ad === 'ozel' && OZEL[ayar.ozel];
        if (oz) {
          var zarf = Math.min(1, yer / .35, Math.max(0, (oz.s - yer) / .35));
          var ham = oz.f(yer, o, md.kolTaraf); for (var e in ham) E[e] = ham[e] * zarf;
        }
        function ek(a) { return E[a] || 0; }
        // Kök: oturunca kalça y=0'a iner, ayakta hafif ağırlık aktarma
        K.kok.position.set(Math.sin(t * .7) * .006 * (1 - o), -md.kalca * o + .004 * nefes * (1 - o) + ek('kokY'), 0);
        sar.rotation.y = s.govdeY;
        K.kalca.rotation.set(0, 0, Math.sin(t * .7) * .025 * (1 - o) + ek('kalcaZ'));
        K.bel.rotation.set(.02 * nefes - .06 * o + ek('belX'), 0, -Math.sin(t * .7) * .02 * (1 - o));
        K.gogus.rotation.set(.015 * nefes, 0, 0);
        if (!K.gogus.userData.y0) K.gogus.userData.y0 = K.gogus.position.y;
        K.gogus.position.y = K.gogus.userData.y0 + ek('gogusY');
        K.bas.rotation.set(s.basX + .03 * Math.sin(t * 1.3) + ek('basX'), s.basY + ek('basY'), -.04 * Math.sin(t * .8) + ek('basZ'));
        // Uyluklar öne (-90°), dizler aşağı; otururken baldırlar sırayla sallanır
        var sal = o * o;
        K.uylukA.rotation.set(-1.5 * o, .08 * o, .05 * o);
        K.uylukB.rotation.set(-1.5 * o, -.08 * o, -.05 * o);
        K.bacakA.rotation.set(1.5 * o + sal * .32 * Math.sin(t * salHiz) + ek('baldir'), 0, 0);
        K.bacakB.rotation.set(1.5 * o + sal * .32 * Math.sin(t * salHiz + 2.4) + ek('baldir'), 0, 0);
        // Kol: şişeyi kaldırıp hafifçe sallar
        K.kol.rotation.set(-.6 * (s.kol + ek('kol')) + .015 * nefes, 0, md.kolTaraf * (-.2 * (s.kol + ek('kol'))) + s.kol * .08 * Math.sin(t * 6) + ek('kolZ'));
        var yeni = boyutla();
        r.render(sahne, kam);
        // "Animasyonları azalt" açıksa ilk duruşta kalır, 2D karakterler gibi
        if (azHareket && simdi - t0 > 1500 && !yeni) { durum.raf = 0; window.addEventListener('resize', function yb() { window.removeEventListener('resize', yb); if (!durum.bitti && !durum.raf) durum.raf = requestAnimationFrame(kare); }); return; }
        durum.raf = requestAnimationFrame(kare);
      }
      durum.raf = requestAnimationFrame(kare);
      return true;
    }).catch(function () { if (etkin === durum) { kap.classList.remove('k3d-hazir'); etkin = null; } return false; });
  }
  window.Karakter3D = { ac: ac, kapat: kapat };
})();
