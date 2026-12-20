import sys, glob, json, re, os, unicodedata
import openpyxl, xlrd

def norm(s):
    if s is None: return ''
    s = unicodedata.normalize('NFC', str(s)).replace('\r', '')
    s = re.sub(r'[ \t\u00a0]+', ' ', s)
    s = '\n'.join(l.strip() for l in s.split('\n'))
    s = re.sub(r'\n{2,}', '\n', s).strip()
    return s

def rows_of(f):
    if f.endswith('.xls'):
        wb = xlrd.open_workbook(f)
        for sh in wb.sheets():
            yield sh.name, [[sh.cell_value(r, c) for c in range(sh.ncols)] for r in range(sh.nrows)]
    else:
        wb = openpyxl.load_workbook(f, read_only=True, data_only=True)
        for n in wb.sheetnames:
            yield n, [list(r) for r in wb[n].iter_rows(values_only=True)]

KEYS = [('ay', lambda h: h in ('AY', 'MONTH', 'MONAT')), ('hafta', lambda h: h.startswith('HAFTA') or h == 'WEEK' or h == 'WOCHE'), ('saat', lambda h: 'SAAT' in h or 'CLASS HOUR' in h or 'UNTERRICHTSEINHEITEN' in h),
        ('tema', lambda h: h == 'LEKTION'), ('konu', lambda h: 'INHALTSRAHMEN' in h), ('cikti', lambda h: 'LERNERGEBNISSE' in h), ('surec', lambda h: 'PROZESSKOMPONENTEN' in h),
        ('olcme', lambda h: 'BEWERTUNG' in h), ('sdb', lambda h: 'SOZIAL-EMOTIONALE' in h), ('deger', lambda h: h == 'WERTE'), ('okur', lambda h: 'BILDUNGSKOMPETENZEN' in h), ('gun', lambda h: h.startswith('NATIONALE UND')),
        ('cikti', lambda h: h == 'KAZANIM' or h == 'KAZANIMLAR' or 'LEARNING OUTCOME' in h or h in ('DİNLEME/İZLEME', 'OKUMA', 'KONUŞMA', 'YAZMA')),
        ('surec', lambda h: 'KAZANIM AÇIKLAMA' in h), ('yontem', lambda h: 'YÖNTEM' in h or 'FUNCTIONS' in h),
        ('tema', lambda h: h in ('THEME', 'UNIT/THEME')), ('konu', lambda h: h in ('CONTENT FRAME', 'METİN', 'KONU/METİN')),
        ('olcme', lambda h: 'ASSESSMENT' in h), ('sdb', lambda h: 'SOCIAL-EMOTIONAL' in h), ('deger', lambda h: h == 'VALUES'),
        ('okur', lambda h: 'LITERACY' in h), ('gun', lambda h: 'NATIONAL CELEBRATIONS' in h),
        ('tema', lambda h: 'TEMA' in h or 'ÜNİTE' in h or 'ÖĞRENME ALANI' in h), ('konu', lambda h: 'KONU' in h or 'İÇERİK' in h),
        ('cikti', lambda h: 'ÖĞRENME ÇIKTI' in h), ('surec', lambda h: 'SÜREÇ' in h), ('olcme', lambda h: 'ÖLÇME' in h),
        ('sdb', lambda h: 'SOSYAL' in h), ('deger', lambda h: h.startswith('DEĞER')), ('okur', lambda h: 'OKURYAZAR' in h),
        ('gun', lambda h: 'BELİRLİ' in h)]

DERS_ADI = {
 'beden-egitimi-ve-oyun': 'Beden Eğitimi ve Oyun', 'beden-egitimi-ve-spor': 'Beden Eğitimi ve Spor', 'bilisim': 'Bilişim Teknolojileri ve Yazılım',
 'fen-bilimleri': 'Fen Bilimleri', 'gorsel-sanatlar': 'Görsel Sanatlar', 'hayat-bilgisi': 'Hayat Bilgisi', 'ilkokul-matematik': 'Matematik',
 'ilkokul-turkce': 'Türkçe', 'ingilizce': 'İngilizce', 'insan-haklari': 'İnsan Hakları, Vatandaşlık ve Demokrasi', 'muzik': 'Müzik',
 'ortaokul-matematik': 'Matematik', 'ortaokul-teknoloji': 'Teknoloji ve Tasarım', 'ortaokul-turkce': 'Türkçe', 'sosyal-bilgiler': 'Sosyal Bilgiler',
 'tc-inkilap': 'T.C. İnkılap Tarihi ve Atatürkçülük'}


JOBS = []
for f in sorted(glob.glob('/tmp/meb/x/**/*.xls*', recursive=True)):
    top = f.split('/tmp/meb/x/')[1].split('/')[0]
    if 'Hecce' in os.path.basename(f) or 'ada-yayin' in top: continue
    JOBS.append((f, next(v for k, v in DERS_ADI.items() if top.startswith(k))))
LISE = [('beden-egitimi', None, 'Beden Eğitimi ve Spor'), ('matematik-dersi', 'ANADOLU', 'Matematik'), ('temel-matematik', None, 'Temel Matematik'),
        ('biyoloji', 'ANADOLU', 'Biyoloji'), ('turk-dili', 'ANADOLU', 'Türk Dili ve Edebiyatı'), ('muzik', None, 'Müzik'),
        ('cografya', 'ANADOLU', 'Coğrafya'), ('gorsel-sanatlar', None, 'Görsel Sanatlar'), ('tarih', 'ANADOLU', 'Tarih'),
        ('fizik', 'ANADOLU', 'Fizik'), ('kimya', 'ANADOLU', 'Kimya')]
for f in sorted(glob.glob('/tmp/meb/x2/**/*.xlsx', recursive=True)):
    b = os.path.basename(f); top = f.split('/tmp/meb/x2/')[1].split('/')[0]
    if b.startswith('._'): continue
    if top.startswith('felsefe'):
        if 'ANADOLU' not in b: continue
        d = 'Sosyoloji' if 'SOSYOLOJ' in b else 'Mantık' if 'MANTIK' in b else 'Psikoloji' if 'KOLOJ' in b else 'Felsefe'
        JOBS.append((f, d)); continue
    for pre, must, d in LISE:
        if top.startswith(pre) and (must is None or must in b):
            JOBS.append((f, d)); break

import glob as _g
JOBS.append((_g.glob('/tmp/meb/xr/*BULUNMAYAN*')[0], 'İngilizce'))
JOBS.append((_g.glob('/tmp/meb/x3/*.xlsx')[0], 'Almanca'))
out = {}
for f, ders in JOBS:
    for sname, rows in rows_of(f):
        title = ' '.join(norm(c) for c in (rows[0] if rows else []) if c)
        m = re.search(r'(\d+)\s*\.?\s*SINIF', title.upper()) or re.search(r'GRADE\s*(\d+)', title.upper()) or re.search(r'(\d+)', sname)
        if not m: continue
        grade = int(m.group(1))
        # header row
        hi = None
        for i, r in enumerate(rows[:8]):
            cells = [norm(c).upper() for c in r]
            if ('AY' in cells and any(c.startswith('HAFTA') for c in cells)) or ('MONTH' in cells and 'WEEK' in cells) or ('MONAT' in cells and 'WOCHE' in cells): hi = i; break
        if hi is None: continue
        hdr = [re.sub(r'\s+', ' ', norm(c)).upper().strip() for c in rows[hi]]
        col = {}; multi = {}
        prevk = None
        for i, h in enumerate(hdr):
            hit = None
            for k, fn in KEYS:
                if h and fn(h):
                    hit = k; break
            if hit:
                if hit not in col: col[hit] = i
                elif hit == 'cikti': multi.setdefault('cikti', []).append(i)
                prevk = hit
            elif not h and prevk == 'cikti':
                multi.setdefault('cikti', []).append(i)
            else:
                prevk = None
        weeks = []; ay = ''
        for r in rows[hi + 1:]:
            g = lambda k: norm(r[col[k]]) if k in col and col[k] < len(r) else ''
            vals = {k: g(k) for k in col}
            for k, idxs in multi.items():
                extra = [norm(r[i]) for i in idxs if i < len(r) and norm(r[i])]
                if extra: vals[k] = '\n'.join([vals.get(k, '')] + extra).strip()
            if not any(vals.values()): continue
            if vals.get('ay'): ay = vals['ay']
            hf = vals.get('hafta', '')
            joined = ' '.join(vals.values()).upper()
            if 'TATİL' in hf.upper() or 'FERIEN' in hf.upper() or ('FERIEN' in joined and not vals.get('cikti')) or ('TATİL' in joined and not vals.get('cikti')):
                weeks.append({'ay': ay, 'hafta': (hf or joined).replace('\n', ' '), 'tatil': True}); continue
            if 'OKUL TEMELLİ' in joined and not vals.get('cikti'):
                w = weeks[-1] if (not hf and weeks) else None
                if w is None:
                    weeks.append({'ay': ay, 'hafta': hf.replace('\n', ' '), 'saat': '', 'tema': 'OKUL TEMELLİ PLANLAMA', 'otp': True})
                else:
                    w['otp'] = True
                continue
            if hf or not weeks or weeks[-1].get('tatil'):
                w = {'ay': ay, 'hafta': hf.replace('\n', ' ')}
                for k in ['saat', 'tema', 'konu', 'cikti', 'surec', 'yontem', 'olcme', 'sdb', 'deger', 'okur', 'gun']:
                    w[k] = vals.get(k, '')
                weeks.append(w)
            else:
                w = weeks[-1]
                for k in ['saat', 'tema', 'konu', 'cikti', 'surec', 'yontem', 'olcme', 'sdb', 'deger', 'okur', 'gun']:
                    v = vals.get(k, '')
                    if v and v not in w.get(k, ''):
                        w[k] = (w.get(k, '') + '\n' + v).strip() if w.get(k) else v
        # carry forward empty programlar arası columns from last filled (merged cells)
        last = {}
        for w in weeks:
            if w.get('tatil'): continue
            if w.get('otp') and not w.get('cikti'): continue
            for k in ['tema', 'cikti', 'surec', 'yontem', 'olcme', 'sdb', 'deger', 'okur']:
                if w.get(k): last[k] = w[k]
                elif k in last: w[k] = last[k]
        if len([w for w in weeks if not w.get('tatil')]) < 10: continue
        out.setdefault(ders, {})[str(grade)] = weeks
        print(ders, grade, len(weeks), sorted(col))
json.dump(out, open('/tmp/meb/planlar.json', 'w'), ensure_ascii=False)
print(os.path.getsize('/tmp/meb/planlar.json'))
