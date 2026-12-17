$ErrorActionPreference = 'Stop'
$source = Join-Path (Split-Path -Parent $PSScriptRoot) 'apps/desktop/src-tauri/src/windows.ps1'
$ast = [Management.Automation.Language.Parser]::ParseFile($source, [ref]$null, [ref]$null)
$function = $ast.Find({ param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Get-RtlComponents' }, $true)
if (-not $function) { throw 'Get-RtlComponents is missing.' }
. ([scriptblock]::Create($function.Extent.Text))

function Test-Path { return $true }
function Find-App([string]$id) {
    if ($id -eq 'qoder') { throw 'Simulated Qoder probe failure' }
    if ($id -eq 'claude-desktop') { throw 'The unused Claude probe must not run' }
    return 'C:\Fixture\app.exe'
}
function CodexRtlStatus { throw 'Simulated Codex probe failure' }

$items = @(Get-RtlComponents 'C:\Fixture')
$zcode = @($items | Where-Object id -eq 'zcode')
$qoder = @($items | Where-Object id -eq 'qoder')
$minimax = @($items | Where-Object id -eq 'minimax-code')
if ($zcode.Count -ne 1 -or -not $zcode[0].available) { throw 'Qoder and Codex failures must not hide ZCode.' }
if ($qoder.Count -ne 0) { throw 'A failed probe must remain unknown, not be reported unavailable.' }
if ($minimax.Count -ne 1 -or -not $minimax[0].available) { throw 'Later adapters must still be checked.' }
if (@($items | Where-Object id -eq 'chatgpt').Count -ne 0) { throw 'A failed Codex probe must not claim availability.' }
Write-Output 'PASS: RTL component failures are isolated and failed probes remain unknown.'
