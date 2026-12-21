// Asistan görsel kimliği: gerçek zamanlı çizilen, içi dolu, akışkan bir enerji kütlesi.
// Birkaç organik yüzey (sinüs toplamlarıyla şekil değiştiren kapalı eğriler) üst üste karışır;
// mor, eflatun, elektrik mavisi ve camgöbeği tonları formun içinde yer değiştirerek akar.
(function () {
  var RENK = [[123, 63, 242], [200, 109, 215], [47, 107, 255], [31, 209, 230], [160, 90, 255]];
  var S = { yogun: 0, hedef: 0, bitis: 0, cv: null, raf: 0, t: 0, son: 0 };

  function karisim(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  // Renk zamanla palette boyunca yumuşakça kayar (keskin geçiş yok)
  function akanRenk(faz) {
    var n = RENK.length, x = ((faz % n) + n) % n, i = Math.floor(x), f = x - i;
    f = f * f * (3 - 2 * f);
    return karisim(RENK[i], RENK[(i + 1) % n], f);
  }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')'; }

  // Kapalı, yumuşak bir yüzey: yarıçap açıya ve zamana göre birkaç sinüsün toplamıyla değişir
  function yuzey(ctx, cx, cy, rx, ry, t, tohum, genlik) {
    var N = 48, p = [];
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2;
      var d = 1 + genlik * (0.55 * Math.sin(2 * a + t * 0.9 + tohum) + 0.30 * Math.sin(3 * a - t * 1.3 + tohum * 2.1) + 0.15 * Math.sin(5 * a + t * 1.7 + tohum * 3.7));
      p.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
    }
    ctx.beginPath();
    var m = function (u, v) { return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; };
    var s = m(p[N - 1], p[0]); ctx.moveTo(s[0], s[1]);
    for (var j = 0; j < N; j++) { var q = m(p[j], p[(j + 1) % N]); ctx.quadraticCurveTo(p[j][0], p[j][1], q[0], q[1]); }
    ctx.closePath();
  }

  function ciz(zaman) {
    var cv = S.cv;
    if (!cv || !document.body.contains(cv)) { S.raf = 0; S.cv = null; return; }
    var dt = S.son ? Math.min(0.05, (zaman - S.son) / 1000) : 0.016; S.son = zaman;
    // Düşünme yoğunluğu hedefe yumuşakça yaklaşır
    if (S.bitis && zaman > S.bitis) { S.hedef = 0; S.bitis = 0; }
    S.yogun += (S.hedef - S.yogun) * Math.min(1, dt * 3.2);
    var Y = S.yogun;
    S.t += dt * (0.55 + 0.4 * Y);
    var t = S.t;

    var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var koyu = document.documentElement.getAttribute('data-tema') === 'koyu';
    ctx.globalCompositeOperation = koyu ? 'lighter' : 'source-over';

    var tip = window.__formTip || 'H';
    if (tip === 'B') { cizB(ctx, W, H, t, Y, koyu); S.raf = requestAnimationFrame(ciz); return; }
    if (tip === 'C') { cizC(ctx, W, H, t, Y, koyu); S.raf = requestAnimationFrame(ciz); return; }
    if (cv.getAttribute('data-tip') !== tip) cv.setAttribute('data-tip', tip);
    var tablo = { D: cizD, E: cizE, F: cizF, G: cizG, H: cizH, I: cizI };
    if (tablo[tip]) { tablo[tip](ctx, W, H, t, Y, koyu, dpr); S.raf = requestAnimationFrame(ciz); return; }
    // Kütle bir yandan öbür yana akar, genişleyip daralır
    var genis = 1 + 0.18 * Math.sin(t * 0.37) + 0.22 * Y;
    var kayma = Math.sin(t * 0.23) * W * 0.10;
    var cx0 = W / 2 + kayma, cy0 = H * 0.50;
    var Rx = Math.min(W * 0.34, 190) * genis, Ry = H * (0.34 + 0.06 * Math.sin(t * 0.51) + 0.06 * Y);

    for (var k = 0; k < 5; k++) {
      var ph = k * 1.37;
      var cx = cx0 + Math.sin(t * (0.41 + k * 0.07) + ph) * Rx * 0.45;
      var cy = cy0 + Math.cos(t * (0.33 + k * 0.05) + ph * 1.3) * Ry * 0.28;
      var rx = Rx * (0.55 + 0.12 * Math.sin(t * 0.6 + ph)), ry = Ry * (0.62 + 0.12 * Math.cos(t * 0.7 + ph));
      var c = akanRenk(t * 0.22 + k * 1.1);
      var g = ctx.createRadialGradient(cx - rx * 0.15, cy - ry * 0.2, 0, cx, cy, Math.max(rx, ry) * 1.15);
      var al = (koyu ? 0.40 : 0.55) + (koyu ? 0.18 : 0.25) * Y;
      g.addColorStop(0, rgba(karisim(c, [255, 255, 255], (koyu ? 0.12 : 0.25) + 0.2 * Y), Math.min(1, al + 0.12)));
      g.addColorStop(0.45, rgba(c, al));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      yuzey(ctx, cx, cy, rx, ry, t * (1 + 0.6 * Y), ph, 0.16 + 0.10 * Y);
      ctx.fill();
    }
    // Merkezde ışık çekirdeği: yoğunluk bölgeler arasında yavaşça dolaşır
    var lx = cx0 + Math.sin(t * 0.47) * Rx * 0.35, ly = cy0 + Math.cos(t * 0.39) * Ry * 0.25;
    var cg = ctx.createRadialGradient(lx, ly, 0, lx, ly, Rx * (0.55 + 0.2 * Y));
    var ci = (koyu ? 0.16 : 0.42) + (koyu ? 0.22 : 0.3) * Y + 0.06 * Math.sin(t * 0.8);
    cg.addColorStop(0, 'rgba(255,255,255,' + ci.toFixed(3) + ')');
    cg.addColorStop(0.5, rgba(akanRenk(t * 0.3 + 2), ci * 0.45));
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = koyu ? 'lighter' : 'screen';
    ctx.fillStyle = cg;
    yuzey(ctx, lx, ly, Rx * 0.6, Ry * 0.75, t * 1.2, 4.2, 0.12 + 0.1 * Y);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    cv.style.setProperty('--parlak', (1 + 0.25 * Y).toFixed(3));

    S.raf = requestAnimationFrame(ciz);
  }

  function dolgu(ctx, cx, cy, r, c, al, beyaz) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba(karisim(c, [255, 255, 255], beyaz), Math.min(1, al + 0.12)));
    g.addColorStop(0.5, rgba(c, al));
    g.addColorStop(1, rgba(c, 0));
    return g;
  }
  // B: Döner loblu çekirdek — merkez etrafında yavaşça dönen, nefes alan üç-dört dolu lob
  function cizB(ctx, W, H, t, Y, koyu) {
    var cx = W / 2 + Math.sin(t * 0.21) * W * 0.04, cy = H * 0.5, R = Math.min(H * 0.42, 70) * (1 + 0.12 * Math.sin(t * 0.43) + 0.2 * Y);
    var al = (koyu ? 0.42 : 0.55) + 0.2 * Y, don = t * (0.25 + 0.5 * Y);
    for (var k = 0; k < 4; k++) {
      var a = don + k * Math.PI / 2 + 0.4 * Math.sin(t * 0.5 + k);
      var uz = R * (0.55 + 0.25 * Math.sin(t * 0.7 + k * 1.9));
      var lx = cx + Math.cos(a) * uz * 1.5, ly = cy + Math.sin(a) * uz * 0.55;
      var c = akanRenk(t * 0.25 + k * 1.3);
      ctx.fillStyle = dolgu(ctx, lx, ly, R * 1.1, c, al, koyu ? 0.1 : 0.2);
      yuzey(ctx, lx, ly, R * 1.05, R * 0.8, t * (1 + Y), k * 1.7, 0.18 + 0.1 * Y);
      ctx.fill();
    }
    ctx.globalCompositeOperation = koyu ? 'lighter' : 'screen';
    ctx.fillStyle = dolgu(ctx, cx, cy, R * 0.9, akanRenk(t * 0.3 + 1), (koyu ? 0.2 : 0.4) + 0.3 * Y, 0.6);
    yuzey(ctx, cx, cy, R * 0.7, R * 0.6, t * 1.3, 2.2, 0.15);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  // C: Geniş akış — ekran boyunca yayılan, başlığın altından aşağı süzülen yatay enerji bandı
  function cizC(ctx, W, H, t, Y, koyu) {
    var al = (koyu ? 0.34 : 0.5) + 0.22 * Y, n = 7;
    for (var k = 0; k < n; k++) {
      var f = (k + 0.5) / n, ph = k * 0.9;
      var cx = W * (f + 0.08 * Math.sin(t * 0.35 + ph)) + Math.sin(t * 0.18) * W * 0.06;
      var cy = H * (0.40 + 0.14 * Math.sin(t * 0.55 + ph * 1.4) + 0.08 * Y * Math.sin(t * 2 + ph));
      var rx = W * (0.13 + 0.04 * Math.sin(t * 0.5 + ph)) * (1 + 0.25 * Y), ry = H * (0.30 + 0.08 * Math.cos(t * 0.6 + ph)) * (1 + 0.2 * Y);
      var c = akanRenk(t * 0.2 + f * 4);
      ctx.fillStyle = dolgu(ctx, cx, cy, Math.max(rx, ry) * 1.2, c, al, koyu ? 0.08 : 0.18);
      yuzey(ctx, cx, cy, rx, ry, t * (1 + 0.8 * Y), ph, 0.15 + 0.1 * Y);
      ctx.fill();
    }
    var lx = W * (0.5 + 0.3 * Math.sin(t * 0.27)), ly = H * 0.42;
    ctx.globalCompositeOperation = koyu ? 'lighter' : 'screen';
    ctx.fillStyle = dolgu(ctx, lx, ly, W * 0.25, akanRenk(t * 0.3 + 3), (koyu ? 0.16 : 0.35) + 0.3 * Y, 0.55);
    yuzey(ctx, lx, ly, W * 0.2, H * 0.3, t * 1.2, 5.1, 0.12);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  // Zemin: üstten başlayıp alt kenarı akışkan biçimde dalgalanan dolu yüzey
  function kenar(W, t, taban, genlik, hiz, tohum) {
    var p = [], N = 40;
    for (var i = 0; i <= N; i++) {
      var x = i / N * W, u = x / W * Math.PI * 2;
      var y = taban + genlik * (0.55 * Math.sin(u * 1.0 + t * hiz + tohum) + 0.30 * Math.sin(u * 2.1 - t * hiz * 1.4 + tohum * 1.7) + 0.15 * Math.sin(u * 3.7 + t * hiz * 2.1 + tohum * 2.9));
      p.push([x, y]);
    }
    return p;
  }
  function zeminYol(ctx, W, p) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, p[0][1]);
    for (var i = 0; i < p.length - 1; i++) { var mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
    ctx.lineTo(W, p[p.length - 1][1]); ctx.lineTo(W, 0); ctx.closePath();
  }
  // Renkleri yatayda akan doğrusal geçiş
  function akanGecis(ctx, W, t, al, kay) {
    var g = ctx.createLinearGradient(-W * 0.5 + kay, 0, W * 1.5 + kay, 0);
    for (var i = 0; i <= 6; i++) g.addColorStop(i / 6, rgba(akanRenk(t * 0.18 + i * 0.85), al));
    return g;
  }
  // D: Akan Perde — tek dolu yüzey; alt kenarı yavaşça dalgalanır, renkler yan yana akar
  function cizD(ctx, W, H, t, Y, koyu) {
    var p = kenar(W, t, H * (0.62 + 0.06 * Math.sin(t * 0.4)) + 8 * Y, H * (0.12 + 0.08 * Y), 0.9 + 1.2 * Y, 0);
    zeminYol(ctx, W, p);
    ctx.fillStyle = akanGecis(ctx, W, t, (koyu ? 0.85 : 0.75), Math.sin(t * 0.25) * W * 0.4);
    ctx.fill();
    // İçeride gezinen ışık (yüzeyin içinde kalır)
    ctx.save(); zeminYol(ctx, W, p); ctx.clip();
    for (var k = 0; k < 3; k++) {
      var lx = W * (0.5 + 0.42 * Math.sin(t * (0.3 + k * 0.11) + k * 2)), ly = H * (0.35 + 0.15 * Math.cos(t * 0.5 + k));
      var g = ctx.createRadialGradient(lx, ly, 0, lx, ly, W * (0.28 + 0.06 * Y));
      g.addColorStop(0, 'rgba(255,255,255,' + ((koyu ? 0.22 : 0.35) + 0.25 * Y).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // Üstten koyulaşan derinlik
    var d = ctx.createLinearGradient(0, 0, 0, H); d.addColorStop(0, koyu ? 'rgba(10,8,40,.45)' : 'rgba(60,30,140,.18)'); d.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = d; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // E: Katmanlı Zemin — farklı hızlarda akan üç yarı saydam katman; derinlik hissi
  function cizE(ctx, W, H, t, Y, koyu) {
    var katman = [[0.78, 0.55, -0.7, 0.0, 0.45], [0.64, 0.75, 0.9, 1.9, 0.6], [0.50, 0.95, -1.2, 3.3, 0.8]];
    katman.forEach(function (k, i) {
      var p = kenar(W, t, H * (k[0] + 0.04 * Math.sin(t * 0.3 + i)) + 6 * Y, H * (0.10 + 0.07 * Y), k[2] * (1 + 1.3 * Y), k[3]);
      zeminYol(ctx, W, p);
      ctx.fillStyle = akanGecis(ctx, W, t + i * 1.6, (koyu ? 0.55 : 0.42) * k[4] + 0.15 * Y, Math.sin(t * 0.2 + i) * W * 0.5);
      ctx.fill();
    });
    var lx = W * (0.5 + 0.35 * Math.sin(t * 0.33)), g = ctx.createRadialGradient(lx, H * 0.25, 0, lx, H * 0.25, W * 0.35);
    g.addColorStop(0, 'rgba(255,255,255,' + ((koyu ? 0.12 : 0.25) + 0.2 * Y).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.8);
  }
  // F: Işıklı Yüzey — dolu zeminin içinde renk kütleleri akar, alt kenar hacimli bir kabarıklıkla dalgalanır
  function cizF(ctx, W, H, t, Y, koyu) {
    var p = kenar(W, t, H * 0.6 + 10 * Y, H * (0.16 + 0.1 * Y), 0.7 + 1.1 * Y, 1.2);
    // ortada hafif kabarma: yüzey orta kısımda aşağı doğru şişer
    p.forEach(function (q) { var u = (q[0] / W - 0.5 - 0.15 * Math.sin(t * 0.27)); q[1] += H * (0.10 + 0.06 * Y) * Math.exp(-u * u * 9); });
    ctx.save(); zeminYol(ctx, W, p); ctx.clip();
    ctx.fillStyle = koyu ? 'rgba(40,20,110,.85)' : 'rgba(110,80,230,.55)'; ctx.fillRect(0, 0, W, H);
    for (var k = 0; k < 6; k++) {
      var cx = W * (0.5 + 0.5 * Math.sin(t * (0.22 + k * 0.05) + k * 1.3)), cy = H * (0.3 + 0.25 * Math.sin(t * 0.37 + k * 2.1));
      var r = W * (0.30 + 0.08 * Math.sin(t * 0.5 + k)) * (1 + 0.2 * Y);
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r), c = akanRenk(t * 0.2 + k * 0.9);
      g.addColorStop(0, rgba(karisim(c, [255, 255, 255], 0.15 + 0.2 * Y), (koyu ? 0.75 : 0.7) + 0.2 * Y)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // alt kenara doğru ışık birikmesi (hacim)
    var e = ctx.createLinearGradient(0, H * 0.35, 0, H); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(255,255,255,' + ((koyu ? 0.14 : 0.22) + 0.2 * Y).toFixed(3) + ')');
    ctx.fillStyle = e; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Yumuşak bitiş maskesi: dalgalı kenar bulanıklaştırılır, aşağı doğru saydamlaşarak zemine karışır
  var MK = null;
  function yumusakBitir(ctx, W, H, dpr, p, bulanik, eriyis) {
    if (!MK) MK = document.createElement('canvas');
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (MK.width !== w || MK.height !== h) { MK.width = w; MK.height = h; }
    var m = MK.getContext('2d');
    m.setTransform(dpr, 0, 0, dpr, 0, 0); m.clearRect(0, 0, W, H);
    m.filter = 'blur(' + bulanik + 'px)';
    // yolu yanlardan taşırarak çiz: yanlarda düz kesik oluşmasın
    m.beginPath(); m.moveTo(-60, -60); m.lineTo(-60, p[0][1]);
    for (var i = 0; i < p.length - 1; i++) { var mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; m.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
    m.lineTo(W + 60, p[p.length - 1][1]); m.lineTo(W + 60, -60); m.closePath();
    var g = m.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(eriyis, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,.15)');
    m.fillStyle = g; m.fill();
    m.filter = 'none';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(MK, 0, 0);
    ctx.restore();
  }
  function genisKenar(W, t, taban, genlik, hiz, tohum) {
    var p = kenar(W + 80, t, taban, genlik, hiz, tohum);
    p.forEach(function (q) { q[0] -= 40; });
    return p;
  }
  // G: Eriyen Zemin — dolu akan yüzey; alt kenarı yumuşayarak zemine karışır
  function cizG(ctx, W, H, t, Y, koyu, dpr) {
    var p = genisKenar(W, t, H * (0.58 + 0.05 * Math.sin(t * 0.4)) + 8 * Y, H * (0.13 + 0.08 * Y), 0.9 + 1.2 * Y, 0);
    ctx.fillStyle = akanGecis(ctx, W, t, koyu ? 0.85 : 0.78, Math.sin(t * 0.25) * W * 0.4);
    ctx.fillRect(0, 0, W, H);
    for (var k = 0; k < 3; k++) {
      var lx = W * (0.5 + 0.42 * Math.sin(t * (0.3 + k * 0.11) + k * 2)), ly = H * (0.35 + 0.15 * Math.cos(t * 0.5 + k));
      var g = ctx.createRadialGradient(lx, ly, 0, lx, ly, W * (0.28 + 0.06 * Y));
      g.addColorStop(0, 'rgba(255,255,255,' + ((koyu ? 0.2 : 0.32) + 0.25 * Y).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    var d = ctx.createLinearGradient(0, 0, 0, H); d.addColorStop(0, koyu ? 'rgba(10,8,40,.45)' : 'rgba(60,30,140,.16)'); d.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = d; ctx.fillRect(0, 0, W, H);
    yumusakBitir(ctx, W, H, dpr, p, 16 + 6 * Y, 0.35);
  }
  // H: Derin Akış — iç içe akan katmanlar; her biri aşağıda daha da incelip zemine iner
  function cizH(ctx, W, H, t, Y, koyu, dpr) {
    var katman = [[0.74, -0.7, 0.0, 0.5], [0.60, 0.9, 1.9, 0.65], [0.46, -1.2, 3.3, 0.85]];
    var alt = null;
    katman.forEach(function (k, i) {
      var p = genisKenar(W, t, H * (k[0] + 0.04 * Math.sin(t * 0.3 + i)) + 6 * Y, H * (0.11 + 0.07 * Y), k[1] * (1 + 0.25 * Y), k[2]);
      if (!alt) alt = p;
      ctx.save(); ctx.filter = 'blur(' + (10 - i * 3) + 'px)';
      ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(-60, p[0][1]);
      for (var j = 0; j < p.length - 1; j++) { var mx = (p[j][0] + p[j + 1][0]) / 2, my = (p[j][1] + p[j + 1][1]) / 2; ctx.quadraticCurveTo(p[j][0], p[j][1], mx, my); }
      ctx.lineTo(W + 60, p[p.length - 1][1]); ctx.lineTo(W + 60, -60); ctx.closePath();
      ctx.fillStyle = akanGecis(ctx, W, t + i * 1.6, (koyu ? 0.6 : 0.5) * k[3] + 0.15 * Y, Math.sin(t * 0.2 + i) * W * 0.5);
      ctx.fill(); ctx.restore();
    });
    var lx = W * (0.5 + 0.35 * Math.sin(t * 0.33)), g = ctx.createRadialGradient(lx, H * 0.25, 0, lx, H * 0.25, W * 0.35);
    g.addColorStop(0, 'rgba(255,255,255,' + ((koyu ? 0.12 : 0.25) + 0.2 * Y).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    yumusakBitir(ctx, W, H, dpr, alt, 12, 0.45);
  }
  // I: Kabaran Taban — ortası aşağı doğru şişen, içinde renklerin gezindiği yüzey; kenarları zemine yayılır
  function cizI(ctx, W, H, t, Y, koyu, dpr) {
    var p = genisKenar(W, t, H * 0.5 + 10 * Y, H * (0.14 + 0.1 * Y), 0.7 + 1.1 * Y, 1.2);
    p.forEach(function (q) { var u = (q[0] / W - 0.5 - 0.15 * Math.sin(t * 0.27)); q[1] += H * (0.16 + 0.06 * Y) * Math.exp(-u * u * 8); });
    ctx.fillStyle = koyu ? 'rgba(40,20,110,.85)' : 'rgba(110,80,230,.5)'; ctx.fillRect(0, 0, W, H);
    for (var k = 0; k < 6; k++) {
      var cx = W * (0.5 + 0.5 * Math.sin(t * (0.22 + k * 0.05) + k * 1.3)), cy = H * (0.3 + 0.25 * Math.sin(t * 0.37 + k * 2.1));
      var r = W * (0.30 + 0.08 * Math.sin(t * 0.5 + k)) * (1 + 0.2 * Y);
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r), c = akanRenk(t * 0.2 + k * 0.9);
      g.addColorStop(0, rgba(karisim(c, [255, 255, 255], 0.12 + 0.2 * Y), (koyu ? 0.6 : 0.68) + 0.2 * Y)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    yumusakBitir(ctx, W, H, dpr, p, 20 + 6 * Y, 0.3);
  }

  window.AsistanForm = {
    bagla: function (cv) {
      S.cv = cv; S.son = 0;
      if (!S.raf) S.raf = requestAnimationFrame(ciz);
    },
    // Asistan düşünürken: form belirgin hareket eder, ışığı artar
    dusun: function (ms) { S.hedef = 1; S.bitis = performance.now() + (ms || 2000); },
    tepki: function () { S.hedef = Math.max(S.hedef, 0.45); S.bitis = Math.max(S.bitis, performance.now() + 700); }
  };
})();
