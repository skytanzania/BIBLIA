# assets/bible — Biblia ndani ya app (offline)

Weka hapa faili **`bible.json`** lililotengenezwa na `tools/import_bible.py`.
Faili hili likiwepo, app inatumia toleo hilo **pekee** (mf. Swahili Revised Union Version) na inafanya kazi **bila mtandao kabisa**.

```bash
python3 tools/import_bible.py FAILI_LA_CHAMA_CHA_BIBLIA.zip
```

⚠️ `bible.json` lina maandiko yenye hakimiliki, hivyo **halipakiwi kwenye GitHub** (`.gitignore`).
GitHub Actions inalipakua kutoka mahali pa siri (secret `BIBLE_JSON_URL`) wakati wa ku-build APK/AAB.
