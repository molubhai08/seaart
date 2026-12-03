<#
.SYNOPSIS
    Starts the SeaArt Forge local image generation server using settings from .env.
#>

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$EnvFile = Join-Path $RootDir ".env"

if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            [Environment]::SetEnvironmentVariable($key, $val, "Process")
        }
    }
}

$ForgeHost = if ($env:FORGE_HOST) { $env:FORGE_HOST } else { "192.168.1.100" }
$ForgePort = if ($env:FORGE_PORT) { $env:FORGE_PORT } else { "7860" }
$ForgeDir  = if ($env:FORGE_DIR)  { $env:FORGE_DIR }  else { Join-Path $RootDir "forge" }

# Detect current Wi-Fi IPv4
$CurrentIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -First 1 -ExpandProperty IPAddress)

$DisplayIp = if ($CurrentIp) { $CurrentIp } else { $ForgeHost }

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   SeaArt Forge Private Server (4GB VRAM Mode)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Local URL   : http://localhost:$ForgePort" -ForegroundColor Green
Write-Host "  Wi-Fi Phone : http://${DisplayIp}:$ForgePort" -ForegroundColor Green
Write-Host "  Outputs API : http://${DisplayIp}:7861" -ForegroundColor Green
Write-Host "  Legacy UI   : https://molubhai08.github.io/seaart/create" -ForegroundColor Magenta
Write-Host "  Outputs Dir : $env:OUTPUTS_DIR" -ForegroundColor DarkGray
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

if ($CurrentIp -and $CurrentIp -ne $ForgeHost) {
    Write-Host "[Notice] Your Wi-Fi IP ($CurrentIp) differs from .env ($ForgeHost)." -ForegroundColor Yellow
}

# Start lightweight outputs gallery server on port 7861 if not already running
$OutputsPy = Join-Path $RootDir "outputs-server.py"
$ForgePython = Join-Path $ForgeDir "system\python\python.exe"
$OutputsBusy = Get-NetTCPConnection -LocalPort 7861 -ErrorAction SilentlyContinue
if ((Test-Path $OutputsPy) -and (Test-Path $ForgePython) -and -not $OutputsBusy) {
    Start-Process -FilePath $ForgePython -ArgumentList "`"$OutputsPy`"" -WindowStyle Hidden
}

$RunBat = Join-Path $ForgeDir "run.bat"
if (-not (Test-Path $RunBat)) {
    Write-Error "Forge launcher not found at $RunBat"
    exit 1
}

Push-Location $ForgeDir
try {
    & cmd.exe /c "`"$RunBat`""
} finally {
    Pop-Location
}
