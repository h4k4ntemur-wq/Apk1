# TYMM'deki İYEP Türkçe sayfalarını okuyup planlar/iyep.js içindeki Türkçe programını sınıfa göre yeniler. Matematik içeriğine dokunmaz.
# Kullanım: curl -o 2.html https://tymm.meb.gov.tr/ilkokullarda-yetistirme-programi-iyep/unite/1832   (3. sınıf: .../unite/1827)
#           python3 tools/iyep_turkce_ayristir.py 2.html 3.html
import html, json, os, re, sys

HEDEF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../app/src/main/assets/www/planlar/iyep.js')
BASLIK = ['Ders Saati', 'Alan Becerileri', 'Eğilimler', 'Programlar Arası Bileşenler', 'Sosyal-Duygusal Öğrenme Becerileri', 'Değerler', 'Okuryazarlık Becerileri',
          'Disiplinler Arası İlişkiler', 'Beceriler Arası İlişkiler', 'Öğrenme Çıktıları ve Süreç Bileşenleri', 'İçerik Çerçevesi', 'Anahtar Kavramlar',
          'Öğrenme Kanıtları (Ölçme ve Değerlendirme)', 'Öğrenme-Öğretme Yaşantıları', 'Temel Kabuller', 'Ön Değerlendirme Süreci', 'Köprü Kurma',
          'Öğrenme-Öğretme Uygulamaları', 'Farklılaştırma', 'Zenginleştirme', 'Destekleme']
# Sayfadaki yazım kusurları. Yarım kalan cümle, programın resmî PDF'inden tamamlandı (ilkokullarda-yetistirme-programi-iyep_20261006, PDF sayfa 20)
DUZELT = [(r'Yazılarındaki uygun davran$', 'Yazılarındaki uygun davranışları sonraki yazılarına aktarır.'), (r'\bol dukları\b', 'oldukları'),
          (r'Konuşma TAB4', 'Konuşma, TAB4'), (r'\bD16\.S', 'D16. S')]

def satirlar(yol):
    s = open(yol, encoding='utf-8').read()
    s = re.sub(r'(?s)<(script|style|svg).*?</\1>|<!--.*?-->', '', s)
    s = re.sub(r'</?(?:p|div|h\d|li|tr|br|td|th|button|a|section|ul)\b[^>]*>', '\n', s)
    out = []
    for l in html.unescape(re.sub(r'<[^>]+>', '', s)).split('\n'):
        l = re.sub(r'\s+', ' ', l).strip()
        for a, b in DUZELT: l = re.sub(a, b, l)
        if l: out.append(l)
    return out

def oku(yol, sinif):
    L = satirlar(yol)
    i = next(n for n, l in enumerate(L) if re.match(r'\d+\. Öğrenme Alanı:', l))
    son = next(n for n, l in enumerate(L) if l.startswith('Güncelleme tarihi'))
    no, ad = re.match(r'(\d+)\. Öğrenme Alanı: (.*)', L[i]).groups()
    if '%d. Sınıf' % sinif not in ad: sys.exit('%s: %d. sınıf sayfası değil (%s)' % (yol, sinif, ad))
    b, cur = {'': []}, ''
    for l in L[i + 1:son]:
        if l in ('Geri', 'Yazdır'): continue
        # Aynı başlık menüde de var; içerik ilk geçişten okunur
        if l in BASLIK and l not in b: cur = l; b[cur] = []
        else: b[cur].append(l)
    eksik = [x for x in BASLIK if x not in b or (not b[x] and x not in ('Programlar Arası Bileşenler', 'Öğrenme-Öğretme Yaşantıları', 'Farklılaştırma'))]
    if eksik: sys.exit(yol + ': bölüm bulunamadı: ' + ', '.join(eksik))
    def m(k):
        t = ' '.join(b[k])
        return t if len(t) < 60 or t.endswith('.') or k in BASLIK[:9] else t + '.'
    # Sayfada bazen iki süreç bileşeni aynı satırda: "d) ... okur. e) ..."
    cikti = []
    for l in b['Öğrenme Çıktıları ve Süreç Bileşenleri']:
        for p in re.split(r'(?<=\.) (?=[a-zçğıöşü]\) )', l):
            cikti.append(p if p.startswith('İ.T.') else '    ' + p)
    return {'no': int(no), 'ad': ad.replace('i', 'İ').replace('ı', 'I').upper(), 'saat': int(m('Ders Saati')), 'aciklama': m(''), 'alanBec': m('Alan Becerileri'), 'egilim': m('Eğilimler'),
            'pab': 'Sosyal-duygusal öğrenme becerileri: %s\nDeğerler: %s\nOkuryazarlık becerileri: %s' % (m(BASLIK[4]), m('Değerler'), m('Okuryazarlık Becerileri')),
            'disiplin': m('Disiplinler Arası İlişkiler'), 'beceriArasi': m('Beceriler Arası İlişkiler'), 'cikti': '\n'.join(cikti),
            'icerik': m('İçerik Çerçevesi') + '\nAnahtar kavramlar: ' + m('Anahtar Kavramlar'), 'kanit': m('Öğrenme Kanıtları (Ölçme ve Değerlendirme)'),
            'kabul': m('Temel Kabuller'), 'onDeg': m('Ön Değerlendirme Süreci'), 'kopru': m('Köprü Kurma'),
            'fark': 'Zenginleştirme: ' + m('Zenginleştirme') + '\nDestekleme: ' + m('Destekleme')}

eski = json.JSONDecoder().raw_decode(open(HEDEF, encoding='utf-8').read().split('window.IYEP_PROGRAM=')[1])[0]
mat = eski['Matematik']
yeni = {'Matematik': mat if isinstance(mat, dict) else {'3': mat}, 'Türkçe': {'2': [oku(sys.argv[1], 2)], '3': [oku(sys.argv[2], 3)]}}
with open(HEDEF, 'w', encoding='utf-8') as f:
    f.write('/* İlkokullarda Yetiştirme Programı (İYEP) öğretim programı, ders ve sınıfa göre: IYEP_PROGRAM[ders][sınıf] (tymm.meb.gov.tr) */\nwindow.IYEP_PROGRAM='
            + json.dumps(yeni, ensure_ascii=False, separators=(',', ':')) + ';\n')
