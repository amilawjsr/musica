# MUSICA One-Line Cloud Installer for Windows (PowerShell)
# Usage: irm https://raw.githubusercontent.com/amilawjsr/musica/main/scripts/install.ps1 | iex
$ErrorActionPreference = "Stop"

$ZipUrl = "https://github.com/amilawjsr/musica/releases/latest/download/musica-v2.2.0-universal.zip"
$TmpZip = Join-Path $env:TEMP "musica-latest.zip"
$TmpExtract = Join-Path $env:TEMP "musica-extract"

Write-Host "`n  * Downloading latest MUSICA Studio from GitHub..." -ForegroundColor Magenta

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "  ! Python 3 is required. Install from https://www.python.org/downloads/ (check 'Add Python to PATH')." -ForegroundColor Yellow
    exit 1
}

Invoke-WebRequest -Uri $ZipUrl -OutFile $TmpZip
if (Test-Path $TmpExtract) { Remove-Item -Recurse -Force $TmpExtract }
Expand-Archive -Path $TmpZip -DestinationPath $TmpExtract -Force

$Installer = Get-ChildItem -Path $TmpExtract -Recurse -Filter "install_windows.ps1" | Select-Object -First 1
if (-not $Installer) {
    throw "Could not find install_windows.ps1 inside release archive."
}

& powershell -ExecutionPolicy Bypass -File $Installer.FullName
Remove-Item -Force $TmpZip -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $TmpExtract -ErrorAction SilentlyContinue
