/* =========================================================
   BIBLIA TAKATIFU — Vitabu 66 vya Biblia (Swahili)
   Imeundwa na SKY TANZANIA TECHNOLOGY
   [USFM id, Jina la Kiswahili, Sura, Jina la Kiingereza, Kundi, vifupisho...]
   ========================================================= */
(function (global) {
  'use strict';

  const GROUPS = {
    torati:  { name: 'Torati', color: '#c9a227' },
    historia:{ name: 'Vitabu vya Historia', color: '#b5835a' },
    hekima:  { name: 'Mashairi na Hekima', color: '#8e7cc3' },
    manabii: { name: 'Manabii Wakubwa', color: '#c06c84' },
    wadogo:  { name: 'Manabii Wadogo', color: '#6c8ebf' },
    injili:  { name: 'Injili', color: '#e0b84f' },
    matendo: { name: 'Historia ya Kanisa', color: '#b5835a' },
    paulo:   { name: 'Nyaraka za Paulo', color: '#7fa37a' },
    jumla:   { name: 'Nyaraka za Jumla', color: '#5fa8a0' },
    unabii:  { name: 'Unabii', color: '#c06c84' }
  };

  const RAW = [
    // ---------------- AGANO LA KALE ----------------
    ['GEN', 'Mwanzo', 50, 'Genesis', 'torati', 'mwa', 'mw', 'gen', 'gn'],
    ['EXO', 'Kutoka', 40, 'Exodus', 'torati', 'kut', 'kt', 'exo', 'ex'],
    ['LEV', 'Mambo ya Walawi', 27, 'Leviticus', 'torati', 'walawi', 'law', 'lev', 'lv'],
    ['NUM', 'Hesabu', 36, 'Numbers', 'torati', 'hes', 'num', 'nm'],
    ['DEU', 'Kumbukumbu la Torati', 34, 'Deuteronomy', 'torati', 'kumbukumbu', 'kum', 'deu', 'dt'],
    ['JOS', 'Yoshua', 24, 'Joshua', 'historia', 'yos', 'josh', 'jos'],
    ['JDG', 'Waamuzi', 21, 'Judges', 'historia', 'waa', 'amu', 'jdg', 'judg'],
    ['RUT', 'Ruthu', 4, 'Ruth', 'historia', 'rut', 'ru', 'ruth'],
    ['1SA', '1 Samweli', 31, '1 Samuel', 'historia', '1sam', '1sa', '1samuel', '1samweli'],
    ['2SA', '2 Samweli', 24, '2 Samuel', 'historia', '2sam', '2sa', '2samuel', '2samweli'],
    ['1KI', '1 Wafalme', 22, '1 Kings', 'historia', '1fal', '1waf', '1ki', '1kings', '1wafalme'],
    ['2KI', '2 Wafalme', 25, '2 Kings', 'historia', '2fal', '2waf', '2ki', '2kings', '2wafalme'],
    ['1CH', '1 Mambo ya Nyakati', 29, '1 Chronicles', 'historia', '1nya', '1ch', '1chr', '1chronicles', '1nyakati', '1mambo'],
    ['2CH', '2 Mambo ya Nyakati', 36, '2 Chronicles', 'historia', '2nya', '2ch', '2chr', '2chronicles', '2nyakati', '2mambo'],
    ['EZR', 'Ezra', 10, 'Ezra', 'historia', 'ezr', 'ezra'],
    ['NEH', 'Nehemia', 13, 'Nehemiah', 'historia', 'neh', 'nehemia'],
    ['EST', 'Esta', 10, 'Esther', 'historia', 'est', 'esther'],
    ['JOB', 'Ayubu', 42, 'Job', 'hekima', 'ayu', 'ay', 'job'],
    ['PSA', 'Zaburi', 150, 'Psalms', 'hekima', 'zab', 'zb', 'psa', 'ps', 'psalm', 'psalms'],
    ['PRO', 'Mithali', 31, 'Proverbs', 'hekima', 'mit', 'mith', 'pro', 'prov', 'pr'],
    ['ECC', 'Mhubiri', 12, 'Ecclesiastes', 'hekima', 'mhu', 'mh', 'ecc', 'eccl'],
    ['SNG', 'Wimbo Ulio Bora', 8, 'Song of Solomon', 'hekima', 'wim', 'wimbo', 'sng', 'song', 'songofsongs'],
    ['ISA', 'Isaya', 66, 'Isaiah', 'manabii', 'isa', 'is'],
    ['JER', 'Yeremia', 52, 'Jeremiah', 'manabii', 'yer', 'jer'],
    ['LAM', 'Maombolezo', 5, 'Lamentations', 'manabii', 'omb', 'mao', 'lam'],
    ['EZK', 'Ezekieli', 48, 'Ezekiel', 'manabii', 'eze', 'ezk', 'ezek'],
    ['DAN', 'Danieli', 12, 'Daniel', 'manabii', 'dan', 'dn'],
    ['HOS', 'Hosea', 14, 'Hosea', 'wadogo', 'hos', 'ho'],
    ['JOL', 'Yoeli', 3, 'Joel', 'wadogo', 'yoe', 'jol', 'joel'],
    ['AMO', 'Amosi', 9, 'Amos', 'wadogo', 'amo', 'am', 'amos'],
    ['OBA', 'Obadia', 1, 'Obadiah', 'wadogo', 'oba', 'ob', 'obad'],
    ['JON', 'Yona', 4, 'Jonah', 'wadogo', 'yon', 'jon', 'jonah'],
    ['MIC', 'Mika', 7, 'Micah', 'wadogo', 'mik', 'mic', 'mi'],
    ['NAM', 'Nahumu', 3, 'Nahum', 'wadogo', 'nah', 'nam', 'na'],
    ['HAB', 'Habakuki', 3, 'Habakkuk', 'wadogo', 'hab', 'hb'],
    ['ZEP', 'Sefania', 3, 'Zephaniah', 'wadogo', 'sef', 'zep', 'zeph'],
    ['HAG', 'Hagai', 2, 'Haggai', 'wadogo', 'hag', 'hg'],
    ['ZEC', 'Zekaria', 14, 'Zechariah', 'wadogo', 'zek', 'zec', 'zech', 'zakaria'],
    ['MAL', 'Malaki', 4, 'Malachi', 'wadogo', 'mal', 'ml'],
    // ---------------- AGANO JIPYA ----------------
    ['MAT', 'Mathayo', 28, 'Matthew', 'injili', 'mt', 'mat', 'math', 'matt'],
    ['MRK', 'Marko', 16, 'Mark', 'injili', 'mk', 'mar', 'mrk', 'mark'],
    ['LUK', 'Luka', 24, 'Luke', 'injili', 'lk', 'luk', 'lu', 'luke'],
    ['JHN', 'Yohana', 21, 'John', 'injili', 'yn', 'yoh', 'jhn', 'jn', 'john'],
    ['ACT', 'Matendo ya Mitume', 28, 'Acts', 'matendo', 'mdo', 'matendo', 'act', 'acts'],
    ['ROM', 'Warumi', 16, 'Romans', 'paulo', 'rum', 'rom', 'ro'],
    ['1CO', '1 Wakorintho', 16, '1 Corinthians', 'paulo', '1kor', '1ko', '1co', '1cor', '1corinthians', '1wakorintho'],
    ['2CO', '2 Wakorintho', 13, '2 Corinthians', 'paulo', '2kor', '2ko', '2co', '2cor', '2corinthians', '2wakorintho'],
    ['GAL', 'Wagalatia', 6, 'Galatians', 'paulo', 'gal', 'ga'],
    ['EPH', 'Waefeso', 6, 'Ephesians', 'paulo', 'efe', 'ef', 'eph'],
    ['PHP', 'Wafilipi', 4, 'Philippians', 'paulo', 'flp', 'fil', 'php', 'phil'],
    ['COL', 'Wakolosai', 4, 'Colossians', 'paulo', 'kol', 'col'],
    ['1TH', '1 Wathesalonike', 5, '1 Thessalonians', 'paulo', '1the', '1th', '1thes', '1thess', '1thessalonians', '1wathesalonike'],
    ['2TH', '2 Wathesalonike', 3, '2 Thessalonians', 'paulo', '2the', '2th', '2thes', '2thess', '2thessalonians', '2wathesalonike'],
    ['1TI', '1 Timotheo', 6, '1 Timothy', 'paulo', '1tim', '1ti', '1timothy', '1timotheo'],
    ['2TI', '2 Timotheo', 4, '2 Timothy', 'paulo', '2tim', '2ti', '2timothy', '2timotheo'],
    ['TIT', 'Tito', 3, 'Titus', 'paulo', 'tit', 'ti', 'titus'],
    ['PHM', 'Filemoni', 1, 'Philemon', 'paulo', 'flm', 'file', 'phm', 'philem'],
    ['HEB', 'Waebrania', 13, 'Hebrews', 'jumla', 'ebr', 'eb', 'heb'],
    ['JAS', 'Yakobo', 5, 'James', 'jumla', 'yak', 'yk', 'jas', 'jam', 'james'],
    ['1PE', '1 Petro', 5, '1 Peter', 'jumla', '1pet', '1pe', '1pt', '1peter', '1petro'],
    ['2PE', '2 Petro', 3, '2 Peter', 'jumla', '2pet', '2pe', '2pt', '2peter', '2petro'],
    ['1JN', '1 Yohana', 5, '1 John', 'jumla', '1yoh', '1yn', '1jn', '1john', '1yohana'],
    ['2JN', '2 Yohana', 1, '2 John', 'jumla', '2yoh', '2yn', '2jn', '2john', '2yohana'],
    ['3JN', '3 Yohana', 1, '3 John', 'jumla', '3yoh', '3yn', '3jn', '3john', '3yohana'],
    ['JUD', 'Yuda', 1, 'Jude', 'jumla', 'yud', 'jud', 'jude'],
    ['REV', 'Ufunuo wa Yohana', 22, 'Revelation', 'unabii', 'ufu', 'uf', 'ufunuo', 'rev', 're', 'revelation']
  ];

  const BOOKS = RAW.map((r, i) => ({
    id: r[0], name: r[1], chapters: r[2], en: r[3], group: r[4],
    nr: i + 1, testament: i < 39 ? 'AK' : 'AJ', aliases: r.slice(5)
  }));

  const BY_ID = {};
  BOOKS.forEach(b => { BY_ID[b.id] = b; });

  // Jedwali la majina yote -> id (kwa kutafuta marejeo)
  const norm = s => String(s || '').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
  const LOOKUP = {};
  BOOKS.forEach(b => {
    [b.id, b.name, b.en, ...b.aliases].forEach(a => { LOOKUP[norm(a)] = b.id; });
  });
  // Majina mbadala ya Kiswahili / Kiingereza
  Object.assign(LOOKUP, {
    'kumbukumbulatorati': 'DEU', 'walawi': 'LEV', 'wimbouliobora': 'SNG', 'songofsolomon': 'SNG',
    'matendoyamitume': 'ACT', 'ufunuowayohana': 'REV', 'mamboyawalawi': 'LEV',
    '1mamboyanyakati': '1CH', '2mamboyanyakati': '2CH', 'psalms': 'PSA', 'psalm': 'PSA',
    'revelationofjohn': 'REV', 'thepsalms': 'PSA', 'canticles': 'SNG', 'sirach': null
  });

  function findBook(text) {
    const k = norm(text);
    if (!k) return null;
    if (LOOKUP[k]) return BY_ID[LOOKUP[k]];
    // anza na (prefix) — mf. "yoha" -> Yohana
    let best = null;
    for (const key in LOOKUP) {
      if (LOOKUP[key] && key.startsWith(k) && k.length >= 2) {
        const b = BY_ID[LOOKUP[key]];
        if (!best || b.nr < best.nr) best = b;
      }
    }
    return best;
  }

  /** "Yohana 3:16-18" -> {book, chapter, verse, verseEnd} */
  function parseRef(input) {
    const s = String(input || '').trim().replace(/\s+/g, ' ');
    const m = s.match(/^([1-3]?\s*[^\d:]+?)\s*(\d+)?(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/i);
    if (!m) return null;
    const book = findBook(m[1]);
    if (!book) return null;
    const chapter = Math.min(Math.max(parseInt(m[2] || '1', 10), 1), book.chapters);
    return {
      book: book.id, chapter,
      verse: m[3] ? parseInt(m[3], 10) : null,
      verseEnd: m[4] ? parseInt(m[4], 10) : null
    };
  }

  function byEnglish(name) {
    const k = norm(name);
    const b = BOOKS.find(x => norm(x.en) === k) || findBook(name);
    return b || null;
  }

  global.BIBLE = { BOOKS, BY_ID, GROUPS, findBook, parseRef, byEnglish, norm,
    TOTAL_CHAPTERS: BOOKS.reduce((a, b) => a + b.chapters, 0) };
})(window);
