$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$requiredFiles = @(
    'repository.yaml',
    'better_terminal/config.yaml',
    'better_terminal/Dockerfile',
    'better_terminal/run.sh',
    'better_terminal/DOCS.md',
    'better_terminal/app/server.py',
    'better_terminal/app/index.html',
    'better_terminal/app/static/app.css',
    'better_terminal/app/static/app.js'
)

foreach ($file in $requiredFiles) {
    $path = Join-Path $root $file
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Missing required file: $file"
    }
}

$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
    & $python.Source -c "import ast, pathlib; ast.parse(pathlib.Path(r'$root/better_terminal/app/server.py').read_text(encoding='utf-8'))"
    if ($LASTEXITCODE -ne 0) { throw 'Python syntax validation failed.' }
} else {
    Write-Warning 'Python was not found; skipped Python syntax validation.'
}

$config = Get-Content -Raw (Join-Path $root 'better_terminal/config.yaml')
foreach ($field in @('name:', 'version:', 'slug:', 'description:', 'arch:', 'ingress: true')) {
    if (-not $config.Contains($field)) {
        throw "config.yaml is missing: $field"
    }
}

$runScript = Get-Content -Raw (Join-Path $root 'better_terminal/run.sh')
if ($runScript.Contains("`r`n")) {
    throw 'run.sh has Windows CRLF line endings; use LF so it runs in the container.'
}

Write-Host 'Better Home Assistant Terminal validation passed.' -ForegroundColor Green
