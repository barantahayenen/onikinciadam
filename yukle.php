<?php
// 12. Adam — beste yükleme (yalnız yönetici). Dosya parça parça (1 MB) gelir; sunucunun yükleme sınırına takılmaz.
// İstek: POST yukle.php?islem=baslat|parca|bitir|sil  ·  X-Kimlik: <Firebase kimlik belirteci>
// Kimlik: Firebase ID token'ı Google'ın açık anahtarlarıyla doğrulanır; e-posta yönetici ve doğrulanmış olmalı.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const PROJE = 'onikinciadam';
const YONETICI = 'baranyenenofficial@gmail.com';
const EN_FAZLA = 40 * 1024 * 1024; // 40 MB
const PARCA_EN_FAZLA = 2 * 1024 * 1024;
$KLASOR = __DIR__ . '/sesler';

function cevap(int $kod, array $v): void { http_response_code($kod); echo json_encode($v, JSON_UNESCAPED_UNICODE); exit; }
function b64(string $s): string { return (string)base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4)); }

function sertifikalar(): array {
  $test = getenv('OA_TEST_SERTIFIKA'); // yalnız yerel test
  if ($test) return json_decode((string)file_get_contents($test), true) ?: [];
  $onbellek = sys_get_temp_dir() . '/oa_firebase_sertifika.json';
  if (is_file($onbellek) && filemtime($onbellek) > time() - 3600) { $v = json_decode((string)file_get_contents($onbellek), true); if ($v) return $v; }
  $ctx = stream_context_create(['http' => ['timeout' => 8]]);
  $ham = @file_get_contents('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', false, $ctx);
  if (!$ham && function_exists('curl_init')) { $c = curl_init('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]); $ham = curl_exec($c); curl_close($c); }
  $v = $ham ? json_decode((string)$ham, true) : null;
  if (!$v) return [];
  @file_put_contents($onbellek, $ham);
  return $v;
}

function yoneticiMi(): bool {
  // Apache/PHP-FPM çoğu kurulumda Authorization başlığını PHP'ye geçirmez → asıl başlık X-Kimlik
  $h = isset($_SERVER['HTTP_X_KIMLIK']) ? 'Bearer ' . $_SERVER['HTTP_X_KIMLIK'] : ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
  if ($h === '' && function_exists('getallheaders')) { foreach (getallheaders() as $k => $v) if (strtolower($k) === 'authorization') $h = $v; }
  if (!preg_match('/^Bearer\s+([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)$/', $h, $m)) return false;
  [$bas, $yuk, $imza] = explode('.', $m[1]);
  $hd = json_decode(b64($bas), true); $pl = json_decode(b64($yuk), true);
  if (!is_array($hd) || !is_array($pl) || ($hd['alg'] ?? '') !== 'RS256') return false;
  $s = sertifikalar(); $kid = (string)($hd['kid'] ?? '');
  if (!isset($s[$kid])) return false;
  if (openssl_verify("$bas.$yuk", b64($imza), $s[$kid], OPENSSL_ALGO_SHA256) !== 1) return false;
  $simdi = time();
  return ($pl['aud'] ?? '') === PROJE && ($pl['iss'] ?? '') === 'https://securetoken.google.com/' . PROJE
    && (int)($pl['exp'] ?? 0) > $simdi && (int)($pl['iat'] ?? PHP_INT_MAX) <= $simdi + 300
    && ($pl['email'] ?? '') === YONETICI && ($pl['email_verified'] ?? false) === true;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') cevap(405, ['hata' => 'yalnız POST']);
if (!yoneticiMi()) cevap(403, ['hata' => 'yetki yok']);
if (!is_dir($KLASOR) && !@mkdir($KLASOR, 0755)) cevap(500, ['hata' => 'sesler klasörü açılamadı']);

$islem = (string)($_GET['islem'] ?? '');
$id = (string)($_GET['id'] ?? '');
if ($islem !== 'baslat' && !preg_match('/^[a-z0-9]{12}$/', $id)) cevap(400, ['hata' => 'geçersiz kimlik']);
$gecici = "$KLASOR/$id.yukleniyor";

switch ($islem) {
  case 'baslat':
    // yarım kalmış eski yüklemeleri temizle (1 saatten eski)
    foreach (glob("$KLASOR/*.yukleniyor") ?: [] as $f) if (filemtime($f) < time() - 3600) @unlink($f);
    $id = substr(bin2hex(random_bytes(8)), 0, 12);
    if (file_put_contents("$KLASOR/$id.yukleniyor", '') === false) cevap(500, ['hata' => 'yazılamadı']);
    cevap(200, ['id' => $id]);
  case 'parca':
    if (!is_file($gecici)) cevap(404, ['hata' => 'yükleme bulunamadı']);
    $veri = (string)file_get_contents('php://input', false, null, 0, PARCA_EN_FAZLA + 1);
    if ($veri === '' || strlen($veri) > PARCA_EN_FAZLA) cevap(400, ['hata' => 'parça boyutu']);
    clearstatcache();
    if (filesize($gecici) + strlen($veri) > EN_FAZLA) { @unlink($gecici); cevap(413, ['hata' => 'dosya 40 MB\'tan büyük']); }
    if (file_put_contents($gecici, $veri, FILE_APPEND | LOCK_EX) === false) cevap(500, ['hata' => 'yazılamadı']);
    clearstatcache(); cevap(200, ['tamam' => true, 'boyut' => filesize($gecici)]);
  case 'bitir':
    if (!is_file($gecici)) cevap(404, ['hata' => 'yükleme bulunamadı']);
    $f = fopen($gecici, 'rb'); $bas = (string)fread($f, 3); fclose($f);
    $mp3 = $bas === 'ID3' || (strlen($bas) >= 2 && ord($bas[0]) === 0xFF && (ord($bas[1]) & 0xE0) === 0xE0);
    if (!$mp3) { @unlink($gecici); cevap(415, ['hata' => 'MP3 değil']); }
    if (!rename($gecici, "$KLASOR/$id.mp3")) cevap(500, ['hata' => 'kaydedilemedi']);
    @chmod("$KLASOR/$id.mp3", 0644);
    cevap(200, ['dosya' => "sesler/$id.mp3"]);
  case 'sil':
    @unlink("$KLASOR/$id.mp3"); @unlink($gecici);
    cevap(200, ['silindi' => true]);
  default:
    cevap(400, ['hata' => 'bilinmeyen işlem']);
}
