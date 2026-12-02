<?php
// Proxy seguro para conectar https://vueloaseguro.es con el backend http://31.220.21.83:8000
// Evita bloqueos de Mixed Content (HTTPS -> HTTP) y CORS en navegadores modernos.

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$endpoint = isset($_GET['endpoint']) ? $_GET['endpoint'] : '';
if (empty($endpoint) || (strpos($endpoint, '/users/api/') !== 0 && strpos($endpoint, '/media/') !== 0)) {
    http_response_code(400);
    header('Content-Type: application/json');
    echo json_encode(['detail' => 'Endpoint no permitido']);
    exit;
}

// Reconstruir otros query params si existen (ej. ?code=DNVGJ7)
$extraParams = $_GET;
unset($extraParams['endpoint']);
$queryStr = http_build_query($extraParams);
$targetUrl = 'http://31.220.21.83:8000' . $endpoint;
if (!empty($queryStr)) {
    $targetUrl .= (strpos($targetUrl, '?') !== false ? '&' : '?') . $queryStr;
}

$ch = curl_init($targetUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 20);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    curl_setopt($ch, CURLOPT_POST, true);
    if (!empty($_FILES)) {
        $postFields = $_POST;
        foreach ($_FILES as $key => $file) {
            if ($file['error'] === UPLOAD_ERR_OK) {
                $postFields[$key] = new CURLFile($file['tmp_name'], $file['type'] ?: 'application/pdf', $file['name']);
            }
        }
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postFields);
    } else {
        $rawBody = file_get_contents('php://input');
        curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody);
        if (!empty($_SERVER['CONTENT_TYPE'])) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: ' . $_SERVER['CONTENT_TYPE']]);
        }
    }
}

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false) {
    http_response_code(502);
    header('Content-Type: application/json');
    echo json_encode(['detail' => 'Error conectando con el servidor backend: ' . $curlErr]);
    exit;
}

if ($contentType) {
    header('Content-Type: ' . $contentType);
}
http_response_code($httpCode ?: 200);
echo $response;

