<?php
/**
 * flashcar.store/vendas -> sistema da Flashcar (Vercel).
 *
 * Proposito: mostrar o sistema dentro do endereco da marca, sem mexer no WordPress. Busca a pagina no sistema e
 *   entrega igual. Os arquivos pesados (scripts, fotos, fontes) ja vem direto da Vercel e os dados direto da
 *   API: por aqui passam so as paginas.
 * Regras importantes: so GET/HEAD; nao repassa cookie nem login; nao devolve o Strict-Transport-Security do
 *   sistema (valeria pra todos os subdominios do flashcar.store). O painel do administrador nao abre aqui:
 *   continua no endereco proprio (ADMIN).
 * Como instalar: copiar este arquivo e o .htaccess pra public_html/vendas. Pra desfazer: apagar a pasta.
 */
const ORIGEM = 'https://radarauto-web.vercel.app';
const PASTA = '/vendas';
const SITE = 'https://flashcar.store';
const ADMIN = 'https://www.radarauto.app';

const CABECALHOS_IDA = [
    'accept', 'accept-language', 'user-agent', 'if-none-match', 'if-modified-since', 'rsc',
    'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch', 'next-url',
];
const CABECALHOS_VOLTA = [
    'content-type', 'cache-control', 'etag', 'last-modified', 'vary', 'content-disposition',
    'content-language', 'x-nextjs-prerender', 'x-nextjs-stale-time', 'x-nextjs-postponed',
    'x-nextjs-rewritten-path', 'x-nextjs-rewritten-query', 'x-nextjs-deployment-id',
    'content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy',
];

function fora_do_ar(): void
{
    http_response_code(502);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    header('Retry-After: 30');
    echo '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        . '<title>Flashcar</title><body style="font-family:sans-serif;text-align:center;padding:20vh 24px">'
        . '<h1>Voltamos em instantes</h1><p>O sistema est&aacute; fora do ar por um momento. Recarregue a p&aacute;gina daqui a pouco.</p></body></html>';
}

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($metodo !== 'GET' && $metodo !== 'HEAD') {
    http_response_code(405);
    header('Allow: GET, HEAD');
    exit;
}

$uri = $_SERVER['REQUEST_URI'] ?? PASTA;
$caminho = explode('?', $uri, 2)[0];
$consulta = explode('?', $uri, 2)[1] ?? '';
if ($caminho !== PASTA && strncmp($caminho, PASTA . '/', strlen(PASTA) + 1) !== 0) {
    http_response_code(404);
    exit;
}

// um endereco so: com www ou sem https vai pro principal (o login fica guardado por endereco). Esta pasta tem as
// proprias regras, entao a do WordPress que leva pro https nao vale aqui. 302: o navegador nao guarda.
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$https = !in_array(strtolower($_SERVER['HTTPS'] ?? ''), ['', 'off'], true)
    || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'
    || ($_SERVER['SERVER_PORT'] ?? '') === '443';
if ($host === 'www.flashcar.store' || !$https) {
    header('Location: ' . SITE . $uri, true, 302);
    exit;
}

if (preg_match('#^/vendas/(admin|app/admin)(/|$)#', $caminho) === 1) {
    header('Location: ' . ADMIN . $uri, true, 302);
    exit;
}

// a hospedagem poe uma barra no fim da pasta (/vendas/); o sistema usa sem barra
if ($caminho === PASTA . '/') {
    $caminho = PASTA;
}

$ida = [];
foreach (CABECALHOS_IDA as $nome) {
    $chave = 'HTTP_' . strtoupper(str_replace('-', '_', $nome));
    if (isset($_SERVER[$chave]) && $_SERVER[$chave] !== '') {
        $ida[] = $nome . ': ' . $_SERVER[$chave];
    }
}

if (!function_exists('curl_init')) {
    error_log('vendas: falta a extensao curl do PHP');
    fora_do_ar();
    exit;
}

// espera curta: cada pagina segura um processo do PHP, e o site da marca usa os mesmos
$status = 0;
$volta = [];
$pedido = curl_init(ORIGEM . $caminho . ($consulta !== '' ? '?' . $consulta : ''));
curl_setopt_array($pedido, [
    CURLOPT_NOBODY => $metodo === 'HEAD',
    CURLOPT_HTTPHEADER => $ida,
    CURLOPT_ENCODING => '',
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 4,
    CURLOPT_TIMEOUT => 12,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HEADERFUNCTION => function ($ch, string $linha) use (&$status, &$volta): int {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $linha, $m)) {
            $status = (int) $m[1];
            $volta = [];
        } elseif (strpos($linha, ':') !== false) {
            [$nome, $valor] = explode(':', $linha, 2);
            $volta[strtolower(trim($nome))] = trim($valor);
        }
        return strlen($linha);
    },
]);
$corpo = curl_exec($pedido);
if ($corpo === false || $status === 0) {
    error_log('vendas: ' . curl_error($pedido));
    fora_do_ar();
    exit;
}

http_response_code($status);
header_remove('X-Powered-By');
foreach (CABECALHOS_VOLTA as $nome) {
    if (isset($volta[$nome])) {
        header($nome . ': ' . $volta[$nome]);
    }
}
if (isset($volta['location'])) {
    header('Location: ' . str_replace(ORIGEM, SITE, $volta['location']), true, $status);
}
// pagina e dados da pagina: ninguem no caminho guarda (cada publicacao muda os arquivos que ela pede)
if (preg_match('#^text/(html|x-component)#i', $volta['content-type'] ?? '') === 1) {
    header('Cache-Control: private, no-cache');
}
header('X-LiteSpeed-Cache-Control: no-cache');
if ($metodo !== 'HEAD' && $status !== 304) {
    echo $corpo;
}
