import json, os, re, sys
d = json.load(open('/tmp/meb/planlar.json'))
dst = sys.argv[1]
os.makedirs(dst, exist_ok=True)
for f in os.listdir(dst): os.remove(os.path.join(dst, f))
TR = str.maketrans('çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU')
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.translate(TR).lower()).strip('-')
index = {}
for ders, grades in d.items():
    for g, weeks in grades.items():
        key = slug(ders) + '-' + g
        index.setdefault(ders, {})[g] = key
        with open(os.path.join(dst, key + '.js'), 'w') as fh:
            fh.write('window.MEB_PLAN=window.MEB_PLAN||{};window.MEB_PLAN[%s]=%s;\n' % (json.dumps(key), json.dumps(weeks, ensure_ascii=False, separators=(',', ':'))))
with open(os.path.join(dst, 'index.js'), 'w') as fh:
    fh.write('/* MEB Türkiye Yüzyılı Maarif Modeli 2026-2027 taslak çerçeve yıllık planları (tymm.meb.gov.tr) */\nwindow.MEB_PLAN_LISTE=%s;\n' % json.dumps(index, ensure_ascii=False))
print(len(os.listdir(dst)))
