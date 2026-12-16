<p align="center">
  <img src="assets/icons/icon-192.png" width="120" alt="Biblia Takatifu">
</p>

<h1 align="center">✝ BIBLIA TAKATIFU — Swahili Bible</h1>
<p align="center"><i>Neno la Mungu kwa Kiswahili — soma, tafuta, sikiliza na shiriki</i></p>
<p align="center"><b>Imeundwa na SKY TANZANIA TECHNOLOGY</b> • 📞 0612710364</p>

---

## 📖 Kuhusu App

**Biblia Takatifu** ni app ya Biblia ya Kiswahili (Progressive Web App) yenye mandhari ya kiroho — rangi ya zambarau ya kifalme, dhahabu na nuru ya msalaba. Inakusanya **matoleo yote ya Kiswahili yaliyo wazi** kutoka kwenye **Open Bible APIs** na kuyaweka mahali pamoja.

Inafanya kazi kwenye simu (Android/iPhone) na kompyuta, inaweza **kusakinishwa kama app**, na inafanya kazi **bila mtandao** baada ya kupakua Biblia.

### ✨ Vipengele

| | Kipengele | Maelezo |
|---|---|---|
| 📚 | **Vitabu 66** | Agano la Kale na Agano Jipya, kwa makundi (Torati, Injili, Nyaraka…) |
| 🔄 | **Matoleo mengi** | Matoleo yote ya Kiswahili kutoka API 5 — chagua unalopenda |
| ✦ | **Mstari wa Leo** | Mstari mpya kila siku, na kitufe cha kunakili, kushiriki na picha |
| 🔍 | **Tafuta** | Kwa rejea (`Yohana 3:16`, `Zab 23`, `1 Kor 13:4-7`) au kwa maneno |
| 🖍 | **Angazia** | Rangi 5 za kuangazia mistari |
| 🔖 | **Alamisho na Kumbukumbu** | Hifadhi mistari na uandike tafakari zako |
| 🔊 | **Sikiliza** | Biblia inasomwa kwa sauti (Text-to-Speech) + audio pale API inapotoa |
| 🖼 | **Picha ya Mstari** | Tengeneza picha nzuri ya mstari kwa WhatsApp/Status |
| 🕊️ | **Mada za Kiroho** | Faraja, Imani, Upendo, Amani, Msamaha, Uponyaji n.k. (mada 14) |
| 🗓️ | **Mpango wa Kusoma** | Biblia nzima kwa siku 365, na kufuatilia maendeleo |
| 📴 | **Offline** | Pakua Biblia nzima — soma na tafuta bila intaneti |
| 🌙 | **Mandhari 3** | Usiku Mtakatifu, Mwanga wa Asubuhi, Ngozi ya Kale |
| Aa | **Kusoma kwa raha** | Ukubwa wa herufi, nafasi ya mistari, Serif/Sans, maneno ya Yesu kwa rangi nyekundu |
| 💾 | **Backup** | Hamisha na rejesha alamisho, rangi na kumbukumbu |

---

## 🌐 Open Bible APIs zilizotumika

| # | API | Kiswahili kinachopatikana | Key? |
|---|---|---|---|
| 1 | [**Free Use Bible API (HelloAO)**](https://bible.helloao.org) — `bible.helloao.org/api` | Matoleo yote ya Kiswahili (lugha `swh`/`swa`/`swc`) yanatafutwa moja kwa moja — Biblia nzima, vichwa, maelezo ya chini, maneno ya Yesu | Hapana |
| 2 | [**getBible API v2**](https://getbible.net) — `api.getbible.net/v2` | `swahili` — Agano Jipya (Public Domain) + matoleo mengine ya `sw` | Hapana |
| 3 | [**bible-api.com**](https://bible-api.com) — `bible-api.com/data` | `swahili` — Agano Jipya (Public Domain), mstari wa nasibu | Hapana |
| 4 | [**The Bible API**](https://thebibleapi.netlify.app) — `thebibleapi.netlify.app` | `swahili` + **utafutaji wa maneno** | Hapana |
| 5 | [**API.Bible**](https://api.bible) — `rest.api.bible/v1` *(hiari)* | Matoleo kama Swahili Union Version, Biblia Habari Njema n.k. (kulingana na key yako) | Ndiyo |

App inauliza kila API orodha yake ya matoleo **wakati inapofunguka**, hivyo toleo jipya la Kiswahili likiongezwa kwenye API, linaonekana kwenye app bila kubadilisha code.

> Haki za kila tafsiri ni za wamiliki wake. Leseni ya kila toleo inaonyeshwa chini ya kila sura.

---

## 📴 Toleo Moja la Offline (Swahili Revised Union Version)

App iko tayari kutumia **toleo moja tu, bila mtandao kabisa** — mf. *Swahili Revised Union Version (SRUV)* — mara leseni ya Chama cha Biblia itakapopatikana.

> SRUV ina hakimiliki: *The Holy Bible in Kiswahili, Revised Union Version © 2013, Bible Society of Tanzania and Bible Society of Kenya.* Usiiweke kwenye app bila ruhusa ya maandishi.

**Hatua baada ya kupata faili na leseni:**
1. Badilisha faili kutoka Chama cha Biblia (USFM, USX, OSIS, VPL, CSV au JSON):
   ```bash
   python3 tools/import_bible.py FAILI_LA_SRUV.zip --protect
   ```
   Inatengeneza `assets/bible/bible.json` na `assets/bible/bible.dat` (iliyolindwa), na ripoti ya vitabu/sura/mistari.
2. Weka `bible.dat` kwenye **repo binafsi (private)**, mf. `skytanzania/biblia-text`.
3. Kwenye repo hii, ongeza secrets:
   - `BIBLE_DAT_URL` = `https://api.github.com/repos/skytanzania/biblia-text/contents/bible.dat`
   - `BIBLE_DAT_TOKEN` = GitHub token (fine-grained, *Contents: Read* kwa repo hiyo binafsi tu)
4. **Actions → Android APK & AAB → Run workflow** → APK/AAB zitakuwa na SRUV ndani, bila mtandao.

Faili likiwepo, app inajizima kwenye API zote: hakuna chaguo la matoleo mengine, utafutaji wote ni wa ndani, na fonts zimo ndani ya app.
Faili lisipokuwepo, app inaendelea kutumia Open Bible APIs kama kawaida.

---

## 🚀 Kuweka App Mtandaoni

### Njia 1 — GitHub Pages (bure)
1. Kwenye repo hii: **Settings → Pages**
2. *Source*: **Deploy from a branch** → `main` / `(root)` → **Save**
3. Baada ya dakika 1–2 app itapatikana: `https://skytanzania.github.io/BIBLIA/`

### Njia 2 — cPanel / Hosting yenye PHP (inapendekezwa)
1. Pakua repo hii kama ZIP (**Code → Download ZIP**)
2. cPanel → **File Manager** → `public_html` (au subdomain kama `biblia.skytanzania.co.tz`) → **Upload** → **Extract**
3. Hakikisha **SSL (https)** imewashwa — inahitajika kwa PWA na Service Worker
4. `proxy.php` itaanza kufanya kazi yenyewe:
   - inahifadhi sura kwenye folda `cache/` ya seva (kasi zaidi, data kidogo kwa watumiaji)
   - inasaidia pale kivinjari kinapozuia API (CORS)
   - inaficha API key ya API.Bible

#### Kuwasha API.Bible (SUV, Habari Njema…)
1. Jisajili bure kwenye <https://api.bible> upate API key
2. Fungua `proxy.php` kisha weka key yako:
   ```php
   define('API_BIBLE_KEY', 'WEKA_KEY_YAKO_HAPA');
   ```
3. Fungua app → **Zaidi → Matoleo ya Biblia → ↻ Onyesha upya orodha**

---

## 🗂 Muundo wa Faili

```
BIBLIA/
├── index.html              # App shell (PWA)
├── manifest.webmanifest    # Kusakinisha app kwenye simu
├── sw.js                   # Service Worker — offline & cache
├── tools/import_bible.py  # Kuingiza Biblia yenye leseni (offline)
├── proxy.php               # (hiari) Proxy + cache kwa cPanel, API.Bible key
├── .htaccess               # Mipangilio ya Apache (cPanel)
└── assets/
    ├── css/app.css         # Mandhari ya kiroho (Usiku / Mwanga / Ngozi)
    ├── icons/              # Icons za app
    └── js/
        ├── books.js        # Vitabu 66 kwa Kiswahili + kusoma marejeo
        ├── content.js      # Mada za kiroho, Mstari wa Leo
        ├── providers.js    # Open Bible APIs zote 5 + offline
        └── app.js          # Programu kuu
```

Hakuna build step wala framework — ni HTML, CSS na JavaScript tupu. Fungua `index.html` kupitia server yoyote (`php -S localhost:8080`) kujaribu.

---

## 📲 App ya Android (APK + AAB)

Folda `android/` ina app ya Android (WebView salama) inayobeba app nzima ndani yake — **inafunguka hata bila mtandao**, na ina:
kushiriki kwa WhatsApp, kuhifadhi picha za mistari (Pictures/Biblia Takatifu), sauti ya kusoma kwa Kiswahili (Android TTS) na kitufe cha nyuma.

- `applicationId`: `tz.co.skytanzania.biblia` • `targetSdk 36` (Android 16, inayotakiwa na Google Play) • `minSdk 24` (Android 7.0+)

### Kupata APK na AAB
GitHub Actions (`.github/workflows/android.yml`) hutengeneza faili zote mbili kila unapo-push kwenye `main`, au ukibonyeza **Actions → Android APK & AAB → Run workflow**.
Faili zinawekwa kwenye **[Releases](../../releases)**:
- `BibliaTakatifu-v1.0.X.apk` — sakinisha moja kwa moja kwenye simu
- `BibliaTakatifu-v1.0.X.aab` — pakia kwenye Google Play Console

### Signing (lazima kwa Google Play)
Weka **secrets 4** kwenye **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Thamani |
|---|---|
| `BIBLIA_KEYSTORE_BASE64` | maudhui ya `KEYSTORE_BASE64.txt` (keystore kwa base64) |
| `BIBLIA_STORE_PASSWORD` | password ya keystore |
| `BIBLIA_KEY_ALIAS` | `biblia` |
| `BIBLIA_KEY_PASSWORD` | password ya key |

Bila secrets, build inasainiwa kwa *debug key* na jina lake linaishia `-TEST` — inafaa kujaribu kwenye simu tu, **si kwa Play Store**.

> ⚠️ **Usiweke keystore (`.jks`) wala password kwenye repo hii** — ni ya umma. Hifadhi keystore mahali salama: ukiipoteza, hutaweza kutoa update za app kwenye Play Store.

### Ku-build kwenye kompyuta yako (Android Studio)
```bash
bash android/sync-web.sh      # nakili app ya web ndani ya Android assets
cd android && gradle assembleRelease bundleRelease
```

---

<p align="center">
  ✝<br>
  <b>SKY TANZANIA TECHNOLOGY</b><br>
  Websites & Mobile Apps • Livestream, Picha & Drone • SALEMASTER • IT/ICT • Graphics & 3D Printing • Social Media • Mafunzo ya IT mtandaoni<br>
  📞 <a href="tel:0612710364">0612710364</a>
</p>
