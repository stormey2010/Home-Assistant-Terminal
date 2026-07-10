$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$requiredFiles = @(
    'repository.yaml',
    'terminal/config.yaml',
    'terminal/Dockerfile',
    'terminal/run.sh',
    'terminal/DOCS.md',
    'terminal/app/server.py',
    'terminal/app/index.html',
    'terminal/app/static/app.css',
    'terminal/app/static/app.js',
    'terminal/app/static/xterm.js',
    'terminal/app/static/xterm.css',
    'terminal/app/static/addon-fit.js',
    'terminal/app/static/addon-web-links.js',
    'terminal/bin/ha_aarch64',
    'terminal/bin/ha_amd64'
)

foreach ($file in $requiredFiles) {
    $path = Join-Path $root $file
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Missing required file: $file"
    }
}

$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
    & $python.Source -c "import ast, pathlib; ast.parse(pathlib.Path(r'$root/terminal/app/server.py').read_text(encoding='utf-8'))"
    if ($LASTEXITCODE -ne 0) { throw 'Python syntax validation failed.' }
} else {
    Write-Warning 'Python was not found; skipped Python syntax validation.'
}

$config = Get-Content -Raw (Join-Path $root 'terminal/config.yaml')
foreach ($field in @('name:', 'version:', 'slug:', 'description:', 'arch:', 'ingress: true')) {
    if (-not $config.Contains($field)) {
        throw "config.yaml is missing: $field"
    }
}

$runScript = Get-Content -Raw (Join-Path $root 'terminal/run.sh')
if ($runScript.Contains("`r`n")) {
    throw 'run.sh has Windows CRLF line endings; use LF so it runs in the container.'
}

Write-Host 'Terminal validation passed.' -ForegroundColor Green
