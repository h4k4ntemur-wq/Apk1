/* 3D karakter: Meshy ile üretilmiş GLB modeli çekmecenin üstünde canlandırır.
   three.js yalnızca 3D karakter seçildiğinde yüklenir (uc/uc3.js). Model iskeletsiz olduğu için
   hareketler bütün gövdeyle yapılır: nefes, sallanma, iki yana bakma, zıplama, dönme, selam. */
(function () {
  var ucSoz = null, modeller = {}, etkin = null;
  function ucYukle() {
    if (window.UC && window.UC.GLTFLoader) return Promise.resolve(window.UC);
    if (ucSoz) return ucSoz;
    ucSoz = new Promise(function (coz, red) {
      var s = document.createElement('script'); s.src = 'uc/uc3.js';
      s.onload = function () { window.UC && window.UC.GLTFLoader ? coz(window.UC) : red(new Error('uc')); };
      s.onerror = function () { ucSoz = null; red(new Error('uc')); };
      document.head.appendChild(s);
    });
    return ucSoz;
  }
  function modelYukle(U, yol) {
    if (!modeller[yol]) modeller[yol] = new Promise(function (coz, red) {
      new U.GLTFLoader().load(yol, function (g) { coz(g.scene); }, null, function (e) { delete modeller[yol]; red(e); });
    });
    return modeller[yol];
  }
  function webglVar() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  function kapat() {
    if (!etkin) return;
    etkin.bitti = true; cancelAnimationFrame(etkin.raf);
    try { etkin.r.dispose(); if (etkin.r.forceContextLoss) etkin.r.forceContextLoss(); } catch (e) { }
    if (etkin.cv && etkin.cv.parentNode) etkin.cv.parentNode.removeChild(etkin.cv);
    etkin = null;
  }
  // Hareket listesi: her biri süre (sn) ve t (0..1) için dönüş/konum farkı verir
  var HAREKET = {
    bak: { s: 2.4, f: function (t) { var a = Math.sin(t * Math.PI * 2); return { ry: a * .55 }; } },
    zipla: { s: .9, f: function (t) { var h = Math.sin(t * Math.PI); return { y: h * .12, sy: 1 - .06 * Math.sin(t * Math.PI * 2) * (t < .2 || t > .8 ? 1 : 0) }; } },
    don: { s: 1.6, f: function (t) { var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; return { ry: e * Math.PI * 2, y: Math.sin(t * Math.PI) * .04 }; } },
    egil: { s: 1.8, f: function (t) { var a = Math.sin(t * Math.PI); return { rx: a * .22, y: -a * .01 }; } },
    salla: { s: 1.6, f: function (t) { return { rz: Math.sin(t * Math.PI * 4) * .09 * Math.sin(t * Math.PI) }; } }
  };
  var SIRA = ['bak', 'salla', 'zipla', 'bak', 'egil', 'don'];
  function ac(kap, yol) {
    kapat();
    if (!kap || !yol || !webglVar()) return Promise.resolve(false);
    var durum = { bitti: false }; etkin = durum;
    return ucYukle().then(function (U) { return modelYukle(U, yol).then(function (sahneModel) { return [U, sahneModel]; }); }).then(function (x) {
      if (durum.bitti) return false;
      var U = x[0], m = x[1];
      var en = kap.clientWidth || 110, boy = kap.clientHeight || 160;
      var r = new U.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setSize(en, boy);
      r.outputColorSpace = U.SRGBColorSpace;
      var cv = r.domElement; cv.className = 'kr-3d';
      var sahne = new U.Scene();
      sahne.add(new U.HemisphereLight(0xffffff, 0x8a8f9c, 2.2));
      var gun = new U.DirectionalLight(0xffffff, 1.6); gun.position.set(1.5, 3, 4); sahne.add(gun);
      // Modeli ayakları y=0'da, boyu 1 birim olacak şekilde ortala
      if (!m.userData.olcu) {
        var kutu = new U.Box3().setFromObject(m), b = new U.Vector3(), mer = new U.Vector3();
        kutu.getSize(b); kutu.getCenter(mer);
        var k = 1 / b.y; m.scale.setScalar(k);
        m.position.set(-mer.x * k, -kutu.min.y * k, -mer.z * k);
        m.userData.olcu = true;
      }
      var sar = new U.Group(); sar.add(m); sahne.add(sar);
      var kam = new U.PerspectiveCamera(30, en / boy, .1, 20);
      // Ayaklar tuvalin altına yakın, baş üstte biraz boşluk kalsın
      var mesafe = 1.18 / (2 * Math.tan(30 * Math.PI / 360));
      kam.position.set(0, .56, mesafe); kam.lookAt(0, .56, 0);
      durum.r = r; durum.cv = cv;
      kap.appendChild(cv); kap.classList.add('k3d-hazir');
      var temelY = -.22, hareket = null, hBas = 0, sonraki = performance.now() + 1500, i = 0, t0 = performance.now();
      function kare(simdi) {
        if (durum.bitti) return;
        var s = (simdi - t0) / 1000, d = { y: 0, rx: 0, ry: 0, rz: 0, sy: 1 };
        if (!hareket && simdi > sonraki) { hareket = HAREKET[SIRA[i++ % SIRA.length]]; hBas = simdi; }
        if (window.__k3dHareket && HAREKET[window.__k3dHareket]) { hareket = HAREKET[window.__k3dHareket]; hBas = simdi; window.__k3dHareket = null; }
        if (hareket) {
          var t = (simdi - hBas) / 1000 / hareket.s;
          if (t >= 1) { hareket = null; sonraki = simdi + 2200 + Math.random() * 2600; }
          else { var o = hareket.f(t); for (var a in o) d[a] = a === 'sy' ? o[a] : d[a] + o[a]; }
        }
        var nefes = Math.sin(s * 2.1);
        sar.position.y = d.y;
        sar.rotation.set(d.rx, temelY + d.ry + Math.sin(s * .5) * .08, d.rz + Math.sin(s * .9) * .015);
        sar.scale.set(1 - nefes * .004, d.sy * (1 + nefes * .008), 1 - nefes * .004);
        r.render(sahne, kam);
        durum.raf = requestAnimationFrame(kare);
      }
      durum.raf = requestAnimationFrame(kare);
      return true;
    }).catch(function () { if (etkin === durum) etkin = null; return false; });
  }
  window.Karakter3D = { ac: ac, kapat: kapat };
})();
