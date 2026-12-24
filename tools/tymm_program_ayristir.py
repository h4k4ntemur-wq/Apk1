import re, sys, json, unicodedata
NOISE = re.compile(r'^\s*(-?\d{1,3}-?|[0-9]{1,2})\s*$')
CODE = re.compile(r'^([A-ZÇĞİÖŞÜ]{1,6}(?:\.[A-ZÇĞİÖŞÜ]{1,4})?)\.(\d{1,2}|IV|III|II|I)\.(\d{1,2})\.(\d{1,2}|[DOKY])\.?\s*(.*)$')
ROMA = {'I': 1, 'II': 2, 'III': 3, 'IV': 4}
CODE3 = re.compile(r'^([A-ZÇĞİÖŞÜ]{2,6})(?:-(IV|III|II|I))?\s?(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?\.?\s+([A-ZÇĞİÖŞÜ“"\'].*)$')
HARF = {'D': 1, 'O': 2, 'K': 3, 'Y': 4}
CODE2 = re.compile(r'^([A-ZÇĞİÖŞÜ]{1,6})\.(\d{1,2})\.(\d{1,2})\.?\s+(.*)$')
HEAD = re.compile(r'^(\d{1,2})\.\s*(ÜNİTE|TEMA|ÖĞRENME ALANI|BÖLÜM|MODÜL)\s*[:：-]?\s*(.*)$')
SAAT = re.compile(r'DERS SAATİ\s*(\d{1,3})?\s*$')
STOP = re.compile(r'^(İÇERİK ÇERÇEVESİ|Anahtar Kavramlar|ÖĞRENME|KANITLARI|Öğrenme-Öğretme|Uygulamaları|DİSİPLİNLER|BECERİLER ARASI|Değerler|Okuryazarlık|PROGRAMLAR ARASI|ALAN BECERİLERİ|KAVRAMSAL|EĞİLİMLER|Sosyal-Duygusal|Ön Değerlendirme|Köprü Kurma|Temel Kabuller|Farklılaştırma|Zenginleştirme|Destekleme|Öğretmen Yansıtmaları|ÖĞRETİM PROGRAMI|.*ÖĞRETİM PROGRAMI$)')
def nf(s): return unicodedata.normalize('NFC', s)
def clean(lines):
    out = []; keep = 0
    for x in lines:
        l = nf(x).replace('\u00ad', '').replace('\x0c', '').rstrip()
        if re.search(r'ÖĞRETİM PROGRAMI\s*$', l) and l.isupper(): continue
        if not l.strip(): continue
        if 'DERS SAATİ' in l: keep = 4; out.append(l); continue
        if keep and re.match(r'^\s*\d{1,3}\s*$', l): out.append(l.strip()); keep = 0; continue
        if keep: keep -= 1
        if NOISE.match(l): continue
        out.append(l)
    return out

def parse(path, izin=()):
    L = clean(open(path, encoding='utf-8', errors='ignore').read().split('\n'))
    units = {}   # (lvl,u) -> dict
    order = []
    lastHead = None; lastHeadI = -99; pendSaat = None; pendI = -99
    defs = {}
    i = 0
    while i < len(L):
        l = L[i].strip()
        m = HEAD.match(l)
        if m and len(m.group(3)) < 90:
            t = m.group(3).strip()
            if not t and i + 1 < len(L): t = L[i+1].strip()
            lastHead = (int(m.group(1)), t); lastHeadI = i
        ms = SAAT.search(l)
        if ms and l.startswith(('DERS SAATİ',)) or (ms and len(l) < 25):
            n = ms.group(1)
            if not n:
                for j in range(i+1, min(i+4, len(L))):
                    if re.match(r'^\d{1,3}$', L[j].strip()): n = L[j].strip(); break
            if n: pendSaat = int(n); pendI = i
        # kod tanımı
        x = re.sub(r'^(ÖĞRENME\s*)?(ÇIKTILARI\s*)?(VE\s*)?(SÜREÇ\s*)?(BİLEŞENLERİ\s*)?', '', l)
        mc = CODE.match(x); lvl = u = k = None
        if mc:
            pre, a, b, c, txt = mc.groups(); lvl, u, k = ROMA.get(a) or int(a), int(b), HARF.get(c) or int(c)
        elif CODE3.match(x):
            m3 = CODE3.match(x); pre, rom, a, b, c, txt = m3.groups()
            if c: lvl, u, k = int(a), int(b), int(c)
            else: lvl, u, k = ROMA.get(rom, 0), int(a), int(b)
        else:
            mc2 = CODE2.match(x)
            if mc2 and (not re.match(r'^(SDB|OB|KB|D|E|DAB)\b', x) or x.split('.')[0] in izin):
                pre, b, c, txt = mc2.groups(); lvl, u, k = 0, int(b), int(c)
        if lvl is not None and (pre in izin or pre not in ('SDB', 'OB', 'KB', 'E', 'D', 'DAB', 'TAB', 'MAB', 'FBAB', 'SBAB')):
            # metnin devamı
            j = i + 1; txt = txt.strip()
            if not txt and j < len(L) and not re.match(r'^[a-zçğıöşü]\)', L[j].strip()) and not CODE.match(L[j].strip()) and not STOP.match(L[j].strip()): txt = L[j].strip(); j += 1
            while j < len(L) and not re.match(r'^[a-zçğıöşü]\)', L[j].strip()) and not CODE.match(L[j].strip()) and not CODE3.match(L[j].strip()) and not STOP.match(L[j].strip()) and len(txt) < 260:
                txt += ' ' + L[j].strip(); j += 1
            sur = []
            while j < len(L):
                s = L[j].strip()
                if re.match(r'^[a-zçğıöşü]\)', s): sur.append(s)
                elif sur and not CODE.match(s) and not STOP.match(s) and not CODE2.match(s) and not CODE3.match(s) and len(sur[-1]) < 400 and not s.isupper(): sur[-1] += ' ' + s
                else: break
                j += 1
            key = (lvl, u)
            if key not in units:
                units[key] = {'lvl': lvl, 'u': u, 'baslik': lastHead[1] if lastHead and lastHead[0] == u and i - lastHeadI < 400 else '', 'saat': pendSaat if pendSaat and i - pendI < 400 else None, 'cikti': {}, 'icerik': [], 'deger': '', 'sdb': '', 'okur': ''}
                order.append(key)
            U = units[key]
            if not U['baslik'] and lastHead and lastHead[0] == u and i - lastHeadI < 400: U['baslik'] = lastHead[1]
            if not U['saat'] and pendSaat and i - pendI < 400: U['saat'] = pendSaat
            kod = (re.match(r'^\S+', x).group(0).rstrip('.') + '.')
            old = U['cikti'].get(k)
            txt = re.sub(r'\s+', ' ', txt).strip()
            if (not old and len(txt) > 12 and 'Öğrenme çıktı' not in txt) or len(sur) and (not old or len(sur) > len(old['surec']) or (len(sur) == len(old['surec']) and len(txt) > len(old['metin']))) and 'Öğrenme çıktı' not in txt:
                U['cikti'][k] = {'kod': kod, 'metin': txt, 'surec': sur}
            i = j; continue
        # içerik çerçevesi / değerler: son görülen üniteye
        if order:
            U = units[order[-1]]
            if l.startswith('İÇERİK ÇERÇEVESİ'):
                items = []; first = l[len('İÇERİK ÇERÇEVESİ'):].strip()
                if first: items.append(first)
                j = i + 1
                while j < len(L) and not STOP.match(L[j].strip()) and len(items) < 25:
                    items.append(L[j].strip()); j += 1
                if not U['icerik'] or len(items) > len(U['icerik']): U['icerik'] = items
            elif l.startswith('Değerler ') and not U['deger']: U['deger'] = l[9:].strip()
            elif l.startswith('Öğrenme Becerileri SDB') and not U['sdb']: U['sdb'] = l[19:].strip()
            elif l.startswith('Okuryazarlık Becerileri') and not U['okur']: U['okur'] = l[23:].strip()
        i += 1
    out = []
    for key in order:
        U = units[key]
        U['cikti'] = [U['cikti'][k] for k in sorted(U['cikti'])]
        out.append(U)
    return out

if __name__ == '__main__':
    for p in sys.argv[1:]:
        r = parse(p)
        lv = {}
        for U in r: lv.setdefault(U['lvl'], []).append(U)
        print('==', p, ' '.join('%s:%d ünite/%s saat/%d çıktı' % (k, len(v), sum((x['saat'] or 0) for x in v), sum(len(x['cikti']) for x in v)) for k, v in sorted(lv.items())))
