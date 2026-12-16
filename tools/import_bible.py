#!/usr/bin/env python3
"""
BIBLIA TAKATIFU — Kuingiza Biblia yenye leseni ndani ya app (offline)
© SKY TANZANIA TECHNOLOGY • 0612710364

Hubadilisha faili la Biblia kutoka Chama cha Biblia (au chanzo kingine chenye leseni)
kuwa  assets/bible/bible.json  — faili moja ambalo app inalisoma bila mtandao.
Faili hilo likiwepo, app inatumia toleo hilo PEKEE (hakuna API wala intaneti).

Mifumo inayokubaliwa (inatambuliwa yenyewe):
  • USFM   (.usfm / .sfm / .txt — faili moja kwa kila kitabu, folda, au .zip)
  • USX    (.usx — folda au .zip)
  • OSIS   (.xml / .osis)
  • VPL / maandishi:  "GEN 1:1 Hapo mwanzo..."  au  "Mwanzo 1:1<TAB>Hapo mwanzo..."
  • CSV / TSV:  book,chapter,verse,text  (kichwa cha safu kinatambuliwa)
  • JSON:  [{"book":"GEN","chapter":1,"verse":1,"text":"..."}]  au muundo wa bible.json

Mfano:
  python3 tools/import_bible.py SRUV_usfm.zip \\
      --id sruv --short SRUV \\
      --name "Biblia Takatifu — Swahili Revised Union Version" \\
      --publisher "Bible Society of Tanzania" \\
      --copyright "The Holy Bible in Kiswahili, Revised Union Version © 2013, Bible Society of Tanzania and Bible Society of Kenya. Imetumika kwa ruhusa."
"""
import argparse
import csv
import gzip
import io
import json
import os
import re
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_OUT = os.path.join(ROOT, 'assets', 'bible', 'bible.json')
KEY = b'SKY-TANZANIA-TECHNOLOGY::BIBLIA-TAKATIFU'   # lazima ilingane na P.local.KEY (providers.js)


def protect(raw):
    """gzip + XOR — faili halisomeki moja kwa moja ndani ya APK (si usimbaji fiche kamili)."""
    z = gzip.compress(raw, 9)
    return bytes(b ^ KEY[i % len(KEY)] for i, b in enumerate(z))

# ----------------------------------------------------------------------------
# Vitabu: USFM id, sura, majina mbadala (OSIS, Kiingereza, Kiswahili)
# ----------------------------------------------------------------------------
BOOKS = [
    ('GEN', 50, 'Gen Genesis Mwanzo Mwa'), ('EXO', 40, 'Exod Exodus Kutoka Kut'), ('LEV', 27, 'Lev Leviticus Walawi Law'),
    ('NUM', 36, 'Num Numbers Hesabu Hes'), ('DEU', 34, 'Deut Deuteronomy Kumbukumbu Kum'), ('JOS', 24, 'Josh Joshua Yoshua Yos'),
    ('JDG', 21, 'Judg Judges Waamuzi Amu'), ('RUT', 4, 'Ruth Ruthu Rut'), ('1SA', 31, '1Sam 1Samuel 1Samweli'),
    ('2SA', 24, '2Sam 2Samuel 2Samweli'), ('1KI', 22, '1Kgs 1Kings 1Wafalme 1Fal'), ('2KI', 25, '2Kgs 2Kings 2Wafalme 2Fal'),
    ('1CH', 29, '1Chr 1Chronicles 1Nyakati 1MamboyaNyakati 1Nya'), ('2CH', 36, '2Chr 2Chronicles 2Nyakati 2MamboyaNyakati 2Nya'),
    ('EZR', 10, 'Ezra Ezr'), ('NEH', 13, 'Neh Nehemiah Nehemia'), ('EST', 10, 'Esth Esther Esta'), ('JOB', 42, 'Job Ayubu Ayu'),
    ('PSA', 150, 'Ps Psa Psalm Psalms Zaburi Zab'), ('PRO', 31, 'Prov Proverbs Mithali Mit'), ('ECC', 12, 'Eccl Ecclesiastes Mhubiri Mhu'),
    ('SNG', 8, 'Song SongofSongs SongofSolomon WimboUlioBora Wim'), ('ISA', 66, 'Isa Isaiah Isaya'), ('JER', 52, 'Jer Jeremiah Yeremia Yer'),
    ('LAM', 5, 'Lam Lamentations Maombolezo Omb'), ('EZK', 48, 'Ezek Ezekiel Ezekieli Eze'), ('DAN', 12, 'Dan Daniel Danieli'),
    ('HOS', 14, 'Hos Hosea'), ('JOL', 3, 'Joel Yoeli Yoe'), ('AMO', 9, 'Amos Amosi Amo'), ('OBA', 1, 'Obad Obadiah Obadia Oba'),
    ('JON', 4, 'Jonah Yona Yon'), ('MIC', 7, 'Mic Micah Mika Mik'), ('NAM', 3, 'Nah Nahum Nahumu'), ('HAB', 3, 'Hab Habakkuk Habakuki'),
    ('ZEP', 3, 'Zeph Zephaniah Sefania Sef'), ('HAG', 2, 'Hag Haggai Hagai'), ('ZEC', 14, 'Zech Zechariah Zekaria Zek'),
    ('MAL', 4, 'Mal Malachi Malaki'), ('MAT', 28, 'Matt Matthew Mathayo Mt'), ('MRK', 16, 'Mark Marko Mk'), ('LUK', 24, 'Luke Luka Lk'),
    ('JHN', 21, 'John Yohana Yn Yoh'), ('ACT', 28, 'Acts MatendoyaMitume Matendo Mdo'), ('ROM', 16, 'Rom Romans Warumi Rum'),
    ('1CO', 16, '1Cor 1Corinthians 1Wakorintho 1Kor'), ('2CO', 13, '2Cor 2Corinthians 2Wakorintho 2Kor'), ('GAL', 6, 'Gal Galatians Wagalatia'),
    ('EPH', 6, 'Eph Ephesians Waefeso Efe'), ('PHP', 4, 'Phil Philippians Wafilipi Flp'), ('COL', 4, 'Col Colossians Wakolosai Kol'),
    ('1TH', 5, '1Thess 1Thessalonians 1Wathesalonike 1The'), ('2TH', 3, '2Thess 2Thessalonians 2Wathesalonike 2The'),
    ('1TI', 6, '1Tim 1Timothy 1Timotheo'), ('2TI', 4, '2Tim 2Timothy 2Timotheo'), ('TIT', 3, 'Titus Tito Tit'),
    ('PHM', 1, 'Phlm Philemon Filemoni Flm'), ('HEB', 13, 'Heb Hebrews Waebrania Ebr'), ('JAS', 5, 'Jas James Yakobo Yak'),
    ('1PE', 5, '1Pet 1Peter 1Petro'), ('2PE', 3, '2Pet 2Peter 2Petro'), ('1JN', 5, '1John 1Yohana 1Yoh'), ('2JN', 1, '2John 2Yohana 2Yoh'),
    ('3JN', 1, '3John 3Yohana 3Yoh'), ('JUD', 1, 'Jude Yuda Yud'), ('REV', 22, 'Rev Revelation UfunuowaYohana Ufunuo Ufu'),
]
CHAPTERS = {b: n for b, n, _ in BOOKS}
ORDER = [b for b, _, _ in BOOKS]


def _norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', s)


LOOKUP = {}
for i, (bid, _, names) in enumerate(BOOKS):
    for n in [bid, str(i + 1)] + names.split():
        LOOKUP[_norm(n)] = bid


def book_id(name):
    k = _norm(name)
    if k in LOOKUP:
        return LOOKUP[k]
    k2 = re.sub(r'^(i{1,3})(?=[a-z])', lambda m: str(len(m.group(1))), k)  # "IISamueli" → "2samueli"
    return LOOKUP.get(k2)


# ----------------------------------------------------------------------------
class Bible:
    def __init__(self):
        self.books = {}      # BOOK -> {ch -> {v -> text}}
        self.headings = {}   # "BOOK.ch" -> {v -> heading}
        self.unknown = set()

    def add(self, book, ch, v, text):
        text = clean(text)
        if not book or not ch or not v or not text:
            return
        b = self.books.setdefault(book, {}).setdefault(int(ch), {})
        b[int(v)] = (b.get(int(v), '') + ' ' + text).strip() if int(v) in b else text

    def heading(self, book, ch, v, text):
        text = clean(text)
        if book and ch and v and text:
            self.headings.setdefault(f'{book}.{int(ch)}', {}).setdefault(str(int(v)), text)

    def to_json(self, meta):
        books = {}
        for bid in ORDER:
            chs = self.books.get(bid)
            if not chs:
                continue
            arr = []
            for c in range(1, max(chs) + 1):
                vs = chs.get(c, {})
                arr.append([tidy(vs.get(v)) for v in range(1, max(vs) + 1)] if vs else [])
            books[bid] = arr
        return {'meta': meta, 'books': books, 'headings': self.headings}


def tidy(t):
    return re.sub(r'\s+([,.;:!?»”’)\]])', r'\1', t) if t else t


def clean(t):
    return re.sub(r'\s+', ' ', str(t or '')).strip()


# ----------------------------- USFM -----------------------------------------
def parse_usfm(text, bible):
    book = ch = v = None
    pending_head = []
    text = re.sub(r'\\f\s.*?\\f\*', '', text, flags=re.S)       # maelezo ya chini
    text = re.sub(r'\\fe\s.*?\\fe\*', '', text, flags=re.S)
    text = re.sub(r'\\x\s.*?\\x\*', '', text, flags=re.S)       # marejeo
    text = re.sub(r'\\\+?w\s+([^|\\]*?)(\|[^\\]*?)?\\\+?w\*', r'\1', text)  # \w neno|lemma\w*
    for raw in re.split(r'(?=\\(?:id|c|v|s\d?|ms\d?|mt\d?|h|toc\d|p|q\d?|m|mi|pi\d?|li\d?|b|d|r|sp|cl|ide|rem|nb|pc|qr|qc|qs)\b)', text):
        line = raw.strip()
        if not line:
            continue
        m = re.match(r'\\(\w+)\s*(.*)', line, re.S)
        if not m:
            if v:
                bible.add(book, ch, v, strip_markers(line))
            continue
        tag, rest = m.group(1), m.group(2)
        if tag == 'id':
            book = book_id(rest.split()[0]) if rest.split() else None
            if not book and rest.split():
                bible.unknown.add(rest.split()[0])
            ch = v = None
        elif tag == 'c':
            ch = int(re.match(r'\d+', rest).group()) if re.match(r'\d+', rest) else None
            v = None
        elif tag == 'v':
            mv = re.match(r'(\d+)(?:[-–]\d+)?\s*(.*)', rest, re.S)
            if mv:
                v = int(mv.group(1))
                for h in pending_head:
                    bible.heading(book, ch, v, h)
                pending_head = []
                bible.add(book, ch, v, strip_markers(mv.group(2)))
        elif re.match(r'(s\d?|ms\d?)$', tag):
            pending_head.append(strip_markers(rest))
        elif tag in ('id', 'ide', 'h', 'rem', 'cl', 'r', 'sp', 'd') or tag.startswith(('toc', 'mt')):
            continue
        else:   # \p \q1 \m ... — maandishi yanaendelea kwenye mstari uliopo
            if v and rest:
                bible.add(book, ch, v, strip_markers(rest))


def strip_markers(t):
    t = re.sub(r'\\\+?[a-z]+\d*\*', '', t)
    t = re.sub(r'\\\+?[a-z]+\d*\s?', '', t)
    return t


# ----------------------------- XML (USX / OSIS) -----------------------------
def local(tag):
    return tag.split('}', 1)[-1]


def parse_usx(root, bible):
    st = {'book': None, 'ch': None, 'v': None, 'head': []}

    def walk(el, skip=False):
        name = local(el.tag)
        style = el.get('style', '')
        if name == 'book':
            st['book'] = book_id(el.get('code', ''))
            return
        if name == 'chapter':
            if el.get('number'):
                st['ch'], st['v'] = int(el.get('number')), None
            walk_tail(el)
            return
        if name == 'verse':
            if el.get('number'):
                st['v'] = int(re.match(r'\d+', el.get('number')).group())
                for h in st['head']:
                    bible.heading(st['book'], st['ch'], st['v'], h)
                st['head'] = []
            elif el.get('eid'):
                st['v'] = None
            walk_tail(el)
            return
        if name in ('note', 'figure'):
            walk_tail(el)
            return
        if name == 'para' and re.match(r'^(s\d?|ms\d?)$', style):
            st['head'].append(''.join(el.itertext()))
            walk_tail(el)
            return
        if name == 'para' and re.match(r'^(h|toc\d|mt\d?|ide|rem|r|d|sp|cl)$', style):
            walk_tail(el)
            return
        if el.text and st['v']:
            bible.add(st['book'], st['ch'], st['v'], el.text)
        for c in el:
            walk(c)
        walk_tail(el)

    def walk_tail(el):
        if el.tail and st['v']:
            bible.add(st['book'], st['ch'], st['v'], el.tail)

    walk(root)


def parse_osis(root, bible):
    st = {'ref': None, 'head': []}

    def start(osis_id):
        p = osis_id.split()[0].split('.')
        if len(p) >= 3:
            st['ref'] = (book_id(p[0]), int(p[1]), int(re.match(r'\d+', p[2]).group()))
            for h in st['head']:
                bible.heading(*st['ref'], h)
            st['head'] = []

    def add(t):
        if st['ref'] and t:
            bible.add(*st['ref'], t)

    def walk(el):
        name = local(el.tag)
        if name in ('note', 'header', 'figure'):
            add(el.tail)
            return
        if name == 'title' and el.get('type') in (None, 'section', 'parallel', 'sub'):
            if el.get('type') in ('section', None, 'sub'):
                st['head'].append(''.join(el.itertext()))
            add(el.tail)
            return
        if name == 'verse':
            if el.get('eID'):
                st['ref'] = None
                return
            if el.get('sID'):
                start(el.get('osisID') or el.get('sID'))
                add(el.tail)
                return
            if el.get('osisID'):
                start(el.get('osisID'))
                add(el.text)
                for c in el:
                    walk(c)
                st['ref'] = None
            return
        add(el.text)
        for c in el:
            walk(c)
        add(el.tail)

    walk(root)


# ----------------------------- Lines / CSV / JSON ---------------------------
LINE_RE = re.compile(r'^\s*((?:[1-3]\s*)?[^\d\t:]+?)\s*(\d+)\s*[:.]\s*(\d+)\s*[\t ]\s*(.+)$')


def parse_lines(text, bible):
    n = 0
    for line in text.splitlines():
        m = LINE_RE.match(line)
        if not m:
            continue
        b = book_id(m.group(1))
        if not b:
            bible.unknown.add(m.group(1).strip())
            continue
        bible.add(b, m.group(2), m.group(3), m.group(4))
        n += 1
    return n


def parse_csv(text, bible):
    dialect = csv.Sniffer().sniff(text[:4096], delimiters=',\t;|')
    rows = list(csv.reader(io.StringIO(text), dialect))
    head = [_norm(h) for h in rows[0]]
    def col(*names):
        for nm in names:
            if nm in head:
                return head.index(nm)
        return None
    cb, cc, cv, ct = col('book', 'bookid', 'b', 'kitabu'), col('chapter', 'c', 'sura'), col('verse', 'v', 'mstari'), col('text', 't', 'maandiko', 'content')
    body = rows[1:] if None not in (cb, cc, cv, ct) else rows
    if None in (cb, cc, cv, ct):
        cb, cc, cv, ct = 0, 1, 2, 3
    for r in body:
        if len(r) <= max(cb, cc, cv, ct):
            continue
        b = book_id(r[cb])
        if not b:
            bible.unknown.add(r[cb]); continue
        bible.add(b, r[cc], r[cv], r[ct])


def parse_json(obj, bible):
    if isinstance(obj, dict) and 'books' in obj and isinstance(obj['books'], dict):   # bible.json tayari
        for b, chs in obj['books'].items():
            for ci, vs in enumerate(chs):
                for vi, t in enumerate(vs):
                    bible.add(book_id(b), ci + 1, vi + 1, t)
        for k, hs in (obj.get('headings') or {}).items():
            b, c = k.split('.')
            for v, h in hs.items():
                bible.heading(book_id(b), int(c), int(v), h)
        return
    rows = obj.get('verses', obj) if isinstance(obj, dict) else obj
    for r in rows:
        b = book_id(r.get('book_id') or r.get('book') or r.get('b') or r.get('book_name') or '')
        bible.add(b, r.get('chapter') or r.get('c'), r.get('verse') or r.get('v'), r.get('text') or r.get('t'))


# ----------------------------- Dispatcher -----------------------------------
def read_inputs(path):
    """Rudisha [(jina, maandishi)] kutoka faili, folda au zip."""
    items = []
    if os.path.isdir(path):
        for dp, _, fs in os.walk(path):
            for f in sorted(fs):
                with open(os.path.join(dp, f), 'rb') as fh:
                    items.append((f, fh.read()))
    elif zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            for n in sorted(z.namelist()):
                if not n.endswith('/'):
                    items.append((os.path.basename(n), z.read(n)))
    else:
        with open(path, 'rb') as fh:
            items.append((os.path.basename(path), fh.read()))
    out = []
    for name, data in items:
        if name.startswith('.'):
            continue
        for enc in ('utf-8-sig', 'utf-16', 'cp1252'):
            try:
                out.append((name, data.decode(enc)))
                break
            except UnicodeDecodeError:
                continue
    return out


def detect_and_parse(name, text, bible):
    head = text.lstrip()[:2000]
    low = name.lower()
    if head.startswith('<') or low.endswith(('.usx', '.xml', '.osis')):
        root = ET.fromstring(text.encode('utf-8'))
        if local(root.tag) == 'usx' or root.find('.//book') is not None and local(root.tag) != 'osis':
            parse_usx(root, bible); return 'USX'
        parse_osis(root, bible); return 'OSIS'
    if head.startswith(('{', '[')) or low.endswith('.json'):
        parse_json(json.loads(text), bible); return 'JSON'
    if re.search(r'^\\id\s', head, re.M) or low.endswith(('.usfm', '.sfm')):
        parse_usfm(text, bible); return 'USFM'
    first = head.splitlines()[0] if head else ''
    if low.endswith(('.csv', '.tsv')) or re.match(r'^\s*(book|kitabu)\b', first, re.I):
        parse_csv(text, bible); return 'CSV'
    if parse_lines(text, bible):
        return 'VPL'
    return None


def main():
    ap = argparse.ArgumentParser(description='Ingiza Biblia yenye leseni kwenye app (offline) — SKY TANZANIA TECHNOLOGY')
    ap.add_argument('input', help='faili, folda au .zip ya Biblia')
    ap.add_argument('--out', default=DEFAULT_OUT)
    ap.add_argument('--id', default='sruv')
    ap.add_argument('--short', default='SRUV')
    ap.add_argument('--name', default='Biblia Takatifu — Swahili Revised Union Version')
    ap.add_argument('--english', default='Swahili Revised Union Version')
    ap.add_argument('--publisher', default='Bible Society of Tanzania')
    ap.add_argument('--website', default='')
    ap.add_argument('--copyright', default='The Holy Bible in Kiswahili, Revised Union Version © 2013, Bible Society of Tanzania and Bible Society of Kenya. Imetumika kwa ruhusa.')
    ap.add_argument('--protect', action='store_true', help='pia andika bible.dat (gzip+XOR) kwa ajili ya APK/AAB')
    ap.add_argument('--no-headings', action='store_true', help='usiweke vichwa vya sehemu')
    a = ap.parse_args()

    bible = Bible()
    kinds = {}
    for name, text in read_inputs(a.input):
        try:
            k = detect_and_parse(name, text, bible)
        except Exception as e:  # faili moja lenye kasoro lisisimamishe mengine
            print(f'  ! {name}: {e}', file=sys.stderr)
            continue
        if k:
            kinds[k] = kinds.get(k, 0) + 1
    if a.no_headings:
        bible.headings = {}

    if not bible.books:
        sys.exit('✗ Hakuna mistari iliyopatikana. Hakikisha mfumo wa faili ni USFM, USX, OSIS, VPL, CSV au JSON.')

    meta = {'id': a.id, 'short': a.short, 'name': a.name, 'english': a.english, 'publisher': a.publisher,
            'website': a.website, 'copyright': a.copyright, 'lang': 'swh'}
    data = bible.to_json(meta)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    with open(a.out, 'wb') as fh:
        fh.write(raw)
    if a.protect:
        dat = os.path.splitext(a.out)[0] + '.dat'
        with open(dat, 'wb') as fh:
            fh.write(protect(raw))
        print(f'✓ Faili lililolindwa: {dat}  ({os.path.getsize(dat) / 1048576:.1f} MB)')

    # --------- Ripoti ---------
    nverses = sum(1 for chs in data['books'].values() for vs in chs for t in vs if t)
    nch = sum(1 for chs in data['books'].values() for vs in chs if any(vs))
    missing_books = [b for b in ORDER if b not in data['books']]
    short_books = [f'{b} ({sum(1 for vs in data["books"][b] if any(vs))}/{CHAPTERS[b]})'
                   for b in data['books'] if sum(1 for vs in data['books'][b] if any(vs)) < CHAPTERS[b]]
    print(f'✓ Imeandikwa: {a.out}  ({os.path.getsize(a.out) / 1048576:.1f} MB)')
    print(f'  Mfumo: {", ".join(f"{k}×{n}" for k, n in kinds.items())}')
    print(f'  Vitabu: {len(data["books"])}/66 • Sura: {nch}/1189 • Mistari: {nverses} (kawaida ~31,100)')
    print(f'  Vichwa vya sehemu: {sum(len(h) for h in data["headings"].values())}')
    if missing_books:
        print(f'  ⚠ Vitabu visivyopatikana: {" ".join(missing_books)}')
    if short_books:
        print(f'  ⚠ Vitabu vyenye sura pungufu: {", ".join(short_books)}')
    if bible.unknown:
        print(f'  ⚠ Majina ya vitabu yasiyotambuliwa: {", ".join(sorted(bible.unknown)[:20])}')
    print('  ⚠ USIWEKE faili hili kwenye GitHub ya umma — lina maandiko yenye hakimiliki.')


if __name__ == '__main__':
    main()
