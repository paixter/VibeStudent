param(
    [int]$Port = 8000,
    [switch]$NoBrowser
)

# Мини-сервер для проекта VibeStudent: нужен, потому что браузер не даёт
# fetch() читать data/data.json с локального диска (протокол file://).

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$contentTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.md'   = 'text/plain; charset=utf-8'
}

$listener = $null
for ($p = $Port; $p -lt ($Port + 10); $p++) {
    try {
        $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
        $candidate.Start()
        $listener = $candidate
        $Port = $p
        break
    } catch { }
}

if ($null -eq $listener) {
    Write-Host 'Не удалось занять порт 8000-8009. Закройте другое окно сервера и попробуйте снова.' -ForegroundColor Red
    Read-Host 'Нажмите Enter, чтобы закрыть'
    exit 1
}

$url = 'http://localhost:' + $Port + '/'
Write-Host ''
Write-Host 'VibeStudent — локальный сервер запущен' -ForegroundColor Green
Write-Host ('Адрес сайта: ' + $url) -ForegroundColor Cyan
Write-Host 'Не закрывайте это окно: пока оно открыто, сайт работает.'
Write-Host 'Остановить сервер — закрыть окно или нажать Ctrl+C.'
Write-Host ''

if (-not $NoBrowser) { Start-Process $url }

while ($true) {
    $client = $null
    try {
        $client = $listener.AcceptTcpClient()
        $stream = $client.GetStream()
        $stream.ReadTimeout = 5000

        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII)
        $requestLine = $reader.ReadLine()
        if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
        while ($true) {
            $line = $reader.ReadLine()
            if ([string]::IsNullOrEmpty($line)) { break }
        }

        $parts = $requestLine.Split(' ')
        $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
        $pathOnly = $rawPath.Split('?')[0]
        $pathOnly = [System.Uri]::UnescapeDataString($pathOnly)
        if ($pathOnly -eq '/') { $pathOnly = '/index.html' }

        $relative = $pathOnly.TrimStart('/').Replace('/', '\')
        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
        $rootFull = [System.IO.Path]::GetFullPath($root)

        if (-not $fullPath.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or
            -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
            $body = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
            $head = 'HTTP/1.1 404 Not Found' + "`r`n" +
                    'Content-Type: text/plain; charset=utf-8' + "`r`n" +
                    'Content-Length: ' + $body.Length + "`r`n" +
                    'Connection: close' + "`r`n`r`n"
            $headBytes = [System.Text.Encoding]::UTF8.GetBytes($head)
            $stream.Write($headBytes, 0, $headBytes.Length)
            $stream.Write($body, 0, $body.Length)
            $stream.Flush()
            continue
        }

        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
        $type = if ($contentTypes.ContainsKey($ext)) { $contentTypes[$ext] } else { 'application/octet-stream' }

        $head = 'HTTP/1.1 200 OK' + "`r`n" +
                'Content-Type: ' + $type + "`r`n" +
                'Content-Length: ' + $bytes.Length + "`r`n" +
                'Cache-Control: no-store' + "`r`n" +
                'Connection: close' + "`r`n`r`n"
        $headBytes = [System.Text.Encoding]::UTF8.GetBytes($head)
        $stream.Write($headBytes, 0, $headBytes.Length)
        $stream.Write($bytes, 0, $bytes.Length)
        $stream.Flush()
    } catch {
    } finally {
        if ($null -ne $client) { $client.Close() }
    }
}