# Create a virtual environment and install the bot.
# Run from anywhere: powershell -ExecutionPolicy Bypass -File scripts\setup.ps1

$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "Python was not found. Install Python 3.9 or newer from python.org, then try again." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "venv")) {
    Write-Host "Creating virtual environment..." -ForegroundColor Cyan
    python -m venv venv
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

Write-Host "Installing dependencies..." -ForegroundColor Cyan
& "venv\Scripts\python.exe" -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installation failed. See the messages above." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Setup complete. Next steps:" -ForegroundColor Green
Write-Host "  1. Open MetaTrader 5 and log in to a DEMO account"
Write-Host "  2. Check the setup:  venv\Scripts\python tools\check_setup.py"
Write-Host "  3. Start the bot:    venv\Scripts\python main.py"
