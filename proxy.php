<?php
/* =========================================================
   BIBLIA TAKATIFU — proxy.php (hiari, kwa cPanel / PHP hosting)
   © SKY TANZANIA TECHNOLOGY • 0612710364
   ---------------------------------------------------------
   Kazi zake:
   1. Kuhifadhi (cache) sura za Biblia kwenye seva yako — app inakuwa na kasi zaidi
   2. Kupitisha maombi pale ambapo kivinjari kinazuia (CORS)
   3. Kuficha API key ya API.Bible (SUV, Biblia Habari Njema n.k.) — isionekane kwa watumiaji
   Ukiweka app kwenye GitHub Pages, faili hili halitumiki na app inafanya kazi moja kwa moja.
   ========================================================= */

// ---- MIPANGILIO ----------------------------------------------------------
// Weka API key yako ya https://api.bible hapa (si lazima). Au tumia environment variable API_BIBLE_KEY.
define('API_BIBLE_KEY', getenv('API_BIBLE_KEY') ?: '');
define('CACHE_DIR', __DIR__ . '/cache');
define('TTL_TEXT', 60 * 60 * 24 * 30);   // sura: siku 30
define('TTL_LIST', 60 * 60 * 24);        // orodha: siku 1
define('MAX_BYTES', 60 * 1024 * 1024);   // 60 MB (Biblia nzima)
define('RATE_PER_MIN', 180);             // maombi kwa dakika kwa IP moja

const ALLOWED_HOSTS = [
    'bible.helloao.org',
    'api.getbible.net',
    'query.getbible.net',
    'bible-api.com',
    'thebibleapi.netlify.app',
];
// -------------------------------------------------------------------------

header('X-Powered-By: SKY TANZANIA TECHNOLOGY');
header('X-Content-Type-Options: nosniff');

function out_json($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ensure_cache_dir(): void {
    if (!is_dir(CACHE_DIR)) {
        @mkdir(CACHE_DIR, 0755, true);
    }
    $ht = CACHE_DIR . '/.htaccess';
    if (!file_exists($ht)) {
        @file_put_contents($ht, "Require all denied\nDeny from all\n");
    }
}

function client_ip(): string {
    return preg_replace('/[^0-9a-fA-F:.]/', '', $_SERVER['REMOTE_ADDR'] ?? '0');
}

function rate_limit(): void {
    ensure_cache_dir();
    $f = CACHE_DIR . '/rl_' . md5(client_ip()) . '_' . date('YmdHi');
    $n = (int) @file_get_contents($f);
    if ($n >= RATE_PER_MIN) {
        out_json(['error' => 'Maombi mengi mno. Subiri kidogo.'], 429);
    }
    @file_put_contents($f, (string) ($n + 1), LOCK_EX);
    // safisha faili za zamani mara chache
    if (mt_rand(1, 200) === 1) {
        foreach (glob(CACHE_DIR . '/rl_*') ?: [] as $old) {
            if (filemtime($old) < time() - 300) @unlink($old);
        }
    }
}

function is_list_url(string $url): bool {
    return (bool) preg_match('~available_translations|translations\.json|books\.json|getBooks|/random|search|verseOfDay|/bibles(\?|$)~', $url)
        || (bool) preg_match('~^https://bible-api\.com/data/[^/]+/?$~', $url);
}

function fetch_remote(string $url, array $headers = []): array {
    $ch = curl_init($url);
    $body = '';
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => false,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT        => 90,
        CURLOPT_HTTPHEADER     => array_merge(['Accept: application/json', 'User-Agent: BibliaTakatifu/1.0 (+SKY TANZANIA TECHNOLOGY)'], $headers),
        CURLOPT_ENCODING       => '',
        CURLOPT_PROTOCOLS      => CURLPROTO_HTTPS,
        CURLOPT_WRITEFUNCTION  => function ($ch, $chunk) use (&$body) {
            $body .= $chunk;
            return strlen($body) > MAX_BYTES ? 0 : strlen($chunk);
        },
    ]);
    curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return [$code, $body, $err];
}

function serve(string $url, array $headers = [], string $keySalt = ''): void {
    ensure_cache_dir();
    $file = CACHE_DIR . '/' . sha1($url . $keySalt) . '.json';
    $ttl = is_list_url($url) ? TTL_LIST : TTL_TEXT;

    if (is_file($file) && filemtime($file) > time() - $ttl) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: public, max-age=86400');
        header('X-Cache: HIT');
        readfile($file);
        exit;
    }

    [$code, $body, $err] = fetch_remote($url, $headers);

    if ($code >= 200 && $code < 300 && $body !== '' && json_decode($body) !== null) {
        @file_put_contents($file, $body, LOCK_EX);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: public, max-age=86400');
        header('X-Cache: MISS');
        echo $body;
        exit;
    }
    // mtandao umeshindikana — tumia cache ya zamani kama ipo
    if (is_file($file)) {
        header('Content-Type: application/json; charset=utf-8');
        header('X-Cache: STALE');
        readfile($file);
        exit;
    }
    out_json(['error' => 'Imeshindikana kupata maandiko', 'status' => $code, 'detail' => $err], $code >= 400 ? $code : 502);
}

// ----------------------------- ROUTES -----------------------------
if (isset($_GET['ping'])) {
    out_json([
        'ok'       => true,
        'apibible' => API_BIBLE_KEY !== '',
        'app'      => 'Biblia Takatifu',
        'by'       => 'SKY TANZANIA TECHNOLOGY',
    ]);
}

rate_limit();

if (isset($_GET['u'])) {
    $url = (string) $_GET['u'];
    $p = parse_url($url);
    if (!$p || ($p['scheme'] ?? '') !== 'https' || empty($p['host']) || isset($p['user']) || isset($p['pass']) || isset($p['port'])
        || !in_array(strtolower($p['host']), ALLOWED_HOSTS, true)) {
        out_json(['error' => 'URL hairuhusiwi'], 400);
    }
    if (preg_match('~\.\.~', $p['path'] ?? '')) {
        out_json(['error' => 'Njia si sahihi'], 400);
    }
    serve($url);
}

if (isset($_GET['apibible'])) {
    if (API_BIBLE_KEY === '') {
        out_json(['error' => 'API.Bible key haijawekwa kwenye proxy.php'], 501);
    }
    $path = (string) $_GET['apibible'];
    if (!preg_match('~^/bibles[A-Za-z0-9_\-./?=&%,]*$~', $path) || strpos($path, '..') !== false) {
        out_json(['error' => 'Njia si sahihi'], 400);
    }
    serve('https://rest.api.bible/v1' . $path, ['api-key: ' . API_BIBLE_KEY], 'k');
}

out_json(['ok' => true, 'msg' => 'Biblia Takatifu proxy — SKY TANZANIA TECHNOLOGY'], 200);
