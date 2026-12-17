$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$adapter = Join-Path $root 'apps\desktop\src-tauri\src\windows.ps1'
$parseErrors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($adapter, [ref]$null, [ref]$parseErrors)
if ($parseErrors.Count) { throw ($parseErrors | Out-String) }
foreach ($name in @('Get-RtlSessionBinding', 'Get-LaunchState', 'Get-LaunchStates')) {
    $definition = $ast.Find({ param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq $name }, $true)
    if (-not $definition) { throw "$name is missing." }
    . ([scriptblock]::Create($definition.Extent.Text))
}
function Find-App($id) { if ($id -eq 'cursor') { 'C:\Fixture\Cursor.exe' } }
function Get-Process { [pscustomobject]@{Path='C:\Fixture\Cursor.exe'; StartTime=$null} }
$binding = Get-RtlSessionBinding 'zcode'
$otherBinding = Get-RtlSessionBinding 'qoder'
$injectorPid = 123
$script:appAlive = $false
$script:injectorAlive = $true
$script:lockOwner = $injectorPid
$script:lockChecks = 0
function Get-NetTCPConnection {
    param($LocalPort, $State, $ErrorAction)
    $script:lockChecks++
    if ($LocalPort -or $State) { throw 'Batch must read sockets once, including Bound sockets.' }
    [pscustomobject]@{LocalPort=$binding.lockPort; OwningProcess=$script:lockOwner; State='Bound'}
    [pscustomobject]@{LocalPort=$otherBinding.lockPort; OwningProcess=456; State='Bound'}
}
function Get-CimInstance {
    param($ClassName, $Filter, $ErrorAction)
    if ($Filter -eq "ProcessId=$injectorPid" -and $script:injectorAlive) { return [pscustomobject]@{Name='node.exe';CommandLine="node `"$($binding.injectorPath)`""} }
    if ($Filter -eq 'ProcessId=456') { return [pscustomobject]@{Name='node.exe';CommandLine="node `"$($otherBinding.injectorPath)`""} }
    if ($Filter -match "Name='ZCode.exe'" -and $script:appAlive) { return [pscustomobject]@{Name='ZCode.exe';CommandLine='C:\Fixture\ZCode.exe'} }
    if ($Filter -match "Name='Qoder.exe'") { return [pscustomobject]@{Name='Qoder.exe';CommandLine='C:\Fixture\Qoder.exe'} }
}
$state = @{id='zcode';rtl=$true;injectorPid=$injectorPid;injectorPath=$binding.injectorPath;port=$binding.port;since='fixture'}
$otherState = @{id='qoder';rtl=$true;injectorPid=456;injectorPath=$otherBinding.injectorPath;port=$otherBinding.port;since='fixture'}
if ((Get-LaunchState $state 'zcode').phase -ne 'idle') { throw 'A surviving injector must not keep a closed ZCode marked running.' }
if ($script:lockChecks -ne 0) { throw 'A closed app must not cause a socket lookup.' }
$script:appAlive = $true
if ((Get-LaunchState $state 'zcode').phase -ne 'running') { throw 'An app with its owned injector must remain running.' }
$script:lockOwner = $injectorPid + 1
if ((Get-LaunchState $state 'zcode').phase -ne 'idle') { throw 'A lock owned by another process must invalidate the RTL session.' }
$script:lockOwner = $injectorPid
$script:injectorAlive = $false
$script:lockChecks = 0
if ((Get-LaunchState $state 'zcode').phase -ne 'idle') { throw 'A dead injector must allow the RTL launcher to repair the session.' }
if ($script:lockChecks -ne 0) { throw 'A dead injector must not cause a socket lookup.' }

$script:injectorAlive = $true
$batch = Get-LaunchStates ([pscustomobject][ordered]@{cursor=$null; zcode=$state; qoder=$otherState})
if (-not $batch.ContainsKey('cursor') -or $null -ne $batch.cursor) { throw 'A failed process read must report only that app as unknown.' }
if (-not $batch.zcode.rtl -or -not $batch.qoder.rtl) { throw 'An unknown app or unrelated lock must not hide valid RTL sessions.' }
if ($script:lockChecks -ne 1) { throw 'All verified RTL sessions must share one socket lookup.' }
Write-Output 'Launch lifecycle: ownership, skipped lookups, shared socket snapshot and per-app errors passed.'
