# MUSICA Desktop App & CLI Installer for Windows
$ErrorActionPreference = "Stop"

$SourceDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$InstallDir = Join-Path $env:LOCALAPPDATA "MUSICA"
$BinDir = Join-Path $InstallDir "bin"

Write-Host "`n  * Installing MUSICA Studio to $InstallDir ..." -ForegroundColor Magenta

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
New-Item -ItemType Directory -Force -Path $BinDir | Out-Null

Copy-Item -Recurse -Force (Join-Path $SourceDir "musica_app") (Join-Path $InstallDir "musica_app")
Copy-Item -Force (Join-Path $SourceDir "pyproject.toml") (Join-Path $InstallDir "pyproject.toml")
Copy-Item -Force (Join-Path $SourceDir "README.md") (Join-Path $InstallDir "README.md")

# Create `musica.cmd` CLI launcher
$CmdContent = @"
@echo off
set "PYTHONPATH=$InstallDir;%PYTHONPATH%"
python -m musica_app.cli %*
"@
Set-Content -Path (Join-Path $BinDir "musica.cmd") -Value $CmdContent -Encoding ASCII

# Create standalone desktop launcher script (opens in app window mode if Edge/Chrome available)
$DesktopLauncher = @"
@echo off
set "PYTHONPATH=$InstallDir;%PYTHONPATH%"
start "" /B pythonw -m musica_app.cli
"@
$LauncherPath = Join-Path $InstallDir "Launch-MUSICA.cmd"
Set-Content -Path $LauncherPath -Value $DesktopLauncher -Encoding ASCII

# Add bin dir to User PATH if missing
$UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($UserPath -notlike "*$BinDir*") {
    [Environment]::SetEnvironmentVariable("Path", "$UserPath;$BinDir", "User")
    Write-Host "  + Added $BinDir to your PATH (open a new terminal to run 'musica')" -ForegroundColor Cyan
}

# Create Desktop & Start Menu shortcuts
$WshShell = New-Object -ComObject WScript.Shell
foreach ($LinkPath in @(
    (Join-Path ([Environment]::GetFolderPath("Desktop")) "MUSICA Studio.lnk"),
    (Join-Path ([Environment]::GetFolderPath("Programs")) "MUSICA Studio.lnk")
)) {
    $Shortcut = $WshShell.CreateShortcut($LinkPath)
    $Shortcut.TargetPath = $LauncherPath
    $Shortcut.WorkingDirectory = $InstallDir
    $Shortcut.Description = "MUSICA — Surreal Music Visualization & Social Video Studio"
    $Shortcut.Save()
}

Write-Host "`n  Done! Launch 'MUSICA Studio' from your Desktop/Start Menu or run 'musica' in Terminal.`n" -ForegroundColor Green
