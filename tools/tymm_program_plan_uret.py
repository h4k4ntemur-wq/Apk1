import json, re, sys, os, unicodedata
sys.path.insert(0, '/tmp/prog/py'); import parse
W = '/home/user/Apk1/app/src/main/assets/www/planlar'
kat = json.load(open('/tmp/prog/katalog.json'))
tl = {}
for l in open('/tmp/prog/tymm_liste.txt'):
    p = [x.strip() for x in l.split(' | ')]
    tl[int(p[0])] = p[1]
src = {}
exec(open(W + '/index.js').read().split('window.MEB_PLAN_LISTE=')[1].rstrip().rstrip(';').join(['src = ', '']))
TR = str.maketrans('çğıöşüâîûÇĞİÖŞÜÂÎÛ', 'cgiosuaiuCGIOSUAIU')
def slug(s): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFC', s).translate(TR).lower()).strip('-')
def key(s):
    s = unicodedata.normalize('NFC', s)
    return re.sub(r'\s+', ' ', re.sub(r"[’'`]", "'", re.sub(r'\bdersi\b', '', s.lower().replace('İ', 'i').replace('I', 'ı'))).replace('-', ' ')).strip()

def tymm_for(ad, g):
    o = {'din kültürü ve ahlak bilgisi': 10 if g <= 8 else 13, 'peygamberimizin hayatı': 11 if g <= 8 else 14,
         "kur'an ı kerim": 12 if g <= 8 else None, 't.c. inkılap tarihi ve atatürkçülük': 25 if g == 12 else None,
         'arapça': 122 if g in (9, 10) else None, 'temel dinî bilgiler': 145 if g == 9 else None}
    k = key(ad)
    if k in o: return o[k]
    if k.startswith('şehrimiz'): return 95
    cand = {key(re.sub(r'\s*\((Temel Eğitim|Ortaöğretim|AİHL)\)', '', v)).replace('dersi', '').strip(): i for i, v in tl.items()}
    k2 = k.replace('bireysel çalgı eğitimi   ', 'bireysel çalgı eğitimi ').replace(' modülü', ' modülü')
    for c, i in cand.items():
        if c == k or c.replace(' ', '') == k.replace(' ', ''): return i
    m = re.match(r'(.+) \((.+)\)$', k)
    if m:
        for c, i in cand.items():
            if c.startswith(m.group(1)) and m.group(2).split()[0] in c: return i
    return None

cache = {}
def program(i):
    if i not in cache:
        f = '/tmp/prog/txt/p%d.txt' % i
        cache[i] = parse.parse(f, ('OB',) if i == 80 else ()) if os.path.exists(f) else []
    return cache[i]

def levels(units):
    lv = {}
    for U in units: lv.setdefault(U['lvl'], []).append(U)
    # örnek sayfadaki gürültü: saatsiz ve az çıktılı düzey
    if len(lv) > 1:
        for k in list(lv):
            if (sum((u['saat'] or 0) for u in lv[k]) == 0 and sum(len(u['cikti']) for u in lv[k]) <= 4) or sum(len(u['cikti']) for u in lv[k]) == 0: del lv[k]
    return lv

def pick(lv, g, siniflar):
    if g in lv: return lv[g]
    ks = sorted(k for k in lv if k < 9 or k > 12) if any(k > 12 or k < 4 for k in lv) else sorted(lv)
    if len(lv) == 1: return list(lv.values())[0]
    if any(k >= 4 for k in lv) and not any(k <= 3 for k in lv): return None  # sınıfa göre program ama bu sınıf yok
    ks = sorted(lv); idx = min(siniflar.index(g) if g in siniflar else 0, len(ks) - 1)
    return lv[ks[idx]]

def plan(units):
    units = [u for u in units if u['cikti']]
    if not units or sum(len(u['cikti']) for u in units) < 3: return None
    for u in units:
        if not u['saat']: u['saat'] = 0
    toplam = sum(u['saat'] for u in units)
    if toplam == 0:
        for u in units: u['saat'] = max(2, len(u['cikti']) * 4)
        toplam = sum(u['saat'] for u in units)
    h = max(1, round(toplam / 34))
    hw = [max(1, round(u['saat'] / h)) for u in units]
    if sum(hw) < 28:
        f = 34 / sum(hw); hw = [max(1, round(x * f)) for x in hw]
    while sum(hw) > 36:
        j = hw.index(max(hw)); hw[j] -= 1
    otp = 37 - sum(hw)
    weeks = []
    for u, n in zip(units, hw):
        tema = ('%d. ÜNİTE: %s' % (u['u'], u['baslik'])) if u['baslik'] else '%d. Ünite' % u['u']
        k = len(u['cikti']); ic = [x for x in u['icerik'] if len(x) < 150]
        for w in range(n):
            a, b = w * k // n, (w + 1) * k // n
            cs = u['cikti'][a:max(b, a + 1)]
            ia, ib = w * len(ic) // n, (w + 1) * len(ic) // n
            konu = ic[ia:max(ib, ia + 1)] if ic else []
            weeks.append({'saat': str(h), 'tema': tema, 'konu': '\n'.join(konu),
                          'cikti': '\n'.join(c['kod'] + ' ' + c['metin'] for c in cs),
                          'surec': '\n'.join('\n'.join(c['surec']) for c in cs), 'yontem': '', 'olcme': '',
                          'sdb': u['sdb'], 'deger': u['deger'], 'okur': u['okur'], 'gun': ''})
    O = {'saat': str(h), 'tema': 'OKUL TEMELLİ PLANLAMA', 'otp': True}
    if otp >= 2:
        weeks.insert(min(17, len(weeks)), dict(O)); otp -= 1
    weeks += [dict(O) for _ in range(otp)]
    return weeks

if __name__ == '__main__':
    eklenen, olmayan, yazilan = [], [], {}
    for ad, sn, t, grp in kat:
        for g in sn:
            if src.get(ad, {}).get(str(g)): continue
            i = tymm_for(ad, g)
            if not i: olmayan.append((ad, g, 'program yok')); continue
            lv = levels(program(i))
            us = pick(lv, g, sn) if lv else None
            p = plan(json.loads(json.dumps(us))) if us else None
            if not p: olmayan.append((ad, g, 'ayrıştırılamadı %s' % i)); continue
            kk = slug(ad) + '-' + str(g)
            js = json.dumps(p, ensure_ascii=False, separators=(',', ':'))
            if js in yazilan:
                src.setdefault(ad, {})[str(g)] = yazilan[js]; eklenen.append((ad, g, i, len([w for w in p if not w.get('otp')]))); continue
            yazilan[js] = kk
            with open(os.path.join(W, kk + '.js'), 'w') as fh:
                fh.write('window.MEB_PLAN=window.MEB_PLAN||{};window.MEB_PLAN[%s]=%s;\n' % (json.dumps(kk), json.dumps(p, ensure_ascii=False, separators=(',', ':'))))
            src.setdefault(ad, {})[str(g)] = kk
            eklenen.append((ad, g, i, len([w for w in p if not w.get('otp')])))
    with open(W + '/index.js', 'w') as fh:
        fh.write('/* MEB Türkiye Yüzyılı Maarif Modeli 2026-2027 çerçeve yıllık planları (tymm.meb.gov.tr). MEB plan yayımlamayan dersler öğretim programındaki ünite, ders saati ve öğrenme çıktılarından haftalara dağıtılarak oluşturuldu. */\nwindow.MEB_PLAN_LISTE=%s;\n' % json.dumps(src, ensure_ascii=False))
    print('eklenen', len(eklenen)); json.dump({'eklenen': eklenen, 'olmayan': olmayan}, open('/tmp/prog/sonuc.json', 'w'), ensure_ascii=False)
    for o in olmayan: print('YOK', o)
