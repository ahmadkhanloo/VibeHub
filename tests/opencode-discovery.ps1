$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$adapter = Join-Path $root 'apps\desktop\src-tauri\src\windows.ps1'
$temp = Join-Path ([IO.Path]::GetTempPath()) ('vibehub-opencode-' + [guid]::NewGuid().ToString('N'))
$old = $env:LOCALAPPDATA
try {
  $env:LOCALAPPDATA = $temp
  function Invoke-Adapter($request) {
    $request.resourceRoot = $root
    $raw = ($request | ConvertTo-Json -Compress) | powershell.exe -NoProfile -ExecutionPolicy Bypass -File $adapter
    $value = (($raw | Where-Object { $_ -like 'VIBEHUB_JSON:*' }) -replace '^VIBEHUB_JSON:','') | ConvertFrom-Json
    if ($value -isnot [array] -and $value.error) { throw $value.error }
    return $value
  }
  $installDir = Join-Path $temp 'Programs\ai.opencode.desktop'
  New-Item -ItemType Directory -Force -Path $installDir | Out-Null
  foreach ($name in @('opencode-desktop.exe', 'OpenCode.exe')) {
    $exe = Join-Path $installDir $name
    New-Item -ItemType File -Path $exe | Out-Null
    $result = @(Invoke-Adapter @{operation='detect'})
    $found = $result | Where-Object id -eq 'opencode'
    if (-not $found.installed -or $found.path -ine $exe) { throw "Desktop OpenCode ($name) was not detected" }
    Remove-Item -LiteralPath $exe -Force
  }
  $current = Join-Path $installDir 'opencode-desktop.exe'
  New-Item -ItemType File -Path $current | Out-Null
  Invoke-Adapter @{operation='app-path';appId='opencode';path=$current} | Out-Null
  $custom = Join-Path $temp 'custom OpenCode\opencode-desktop.exe'
  New-Item -ItemType Directory -Force -Path (Split-Path $custom) | Out-Null
  New-Item -ItemType File -Path $custom | Out-Null
  Invoke-Adapter @{operation='app-path';appId='opencode';path=$custom} | Out-Null
  $found = @(Invoke-Adapter @{operation='detect'}) | Where-Object id -eq 'opencode'
  if ($found.path -ine $custom) { throw 'Saved opencode-desktop.exe path was not detected' }
  $result = Invoke-Adapter @{operation='rtl-components'}
  $component = @($result) | Where-Object id -eq 'opencode'
  if (-not $component -or -not $component.available) { throw 'OpenCode RTL component was not available while opencode-desktop.exe was detected' }
  Set-Content -LiteralPath (Join-Path (Split-Path $custom) 'opencode-cli.version') -Value '2.6.3' -Encoding ascii
  $component = @(Invoke-Adapter @{operation='rtl-components'}) | Where-Object id -eq 'opencode'
  if ($component.available -or $component.setupSupported) { throw 'Rune-based OpenCode must not advertise the legacy CDP RTL adapter' }
  $reason = $null
  try { Invoke-Adapter @{operation='launch';req=@{appId='opencode';rtl=$true}} | Out-Null } catch { $reason = $_.Exception.Message }
  if ($reason -ne 'VIBEHUB_OPENCODE_RUNE_RTL_UNSUPPORTED') { throw "Expected explicit Rune incompatibility, got: $reason" }
  Write-Host 'OpenCode desktop detected (opencode-desktop.exe and legacy OpenCode.exe)'
} finally {
  $env:LOCALAPPDATA = $old
  Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
