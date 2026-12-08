$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$sandbox = Join-Path ([IO.Path]::GetTempPath()) ('vibehub-native-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -Path $sandbox -ItemType Directory
$profileFile = Join-Path $sandbox "profile-' فارسی.ps1"
$adapter = Join-Path $repo 'apps\desktop\src-tauri\src\windows.ps1'
$passed = 0
function Assert($condition, [string]$message) { if (-not $condition) { throw $message }; $script:passed++ }
function Run-Adapter($request) {
    $request.resourceRoot = $repo
    $start = [Diagnostics.ProcessStartInfo]::new('powershell.exe')
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.RedirectStandardInput = $true
    $start.RedirectStandardOutput = $true
    $start.RedirectStandardError = $true
    $start.StandardOutputEncoding = [Text.UTF8Encoding]::new($false)
    $start.StandardInputEncoding = [Text.UTF8Encoding]::new($false)
    $start.EnvironmentVariables['VIBEHUB_TEST_PROFILE'] = $profileFile
    $start.EnvironmentVariables['VIBEHUB_TEST_ADAPTER'] = $adapter
    $start.EnvironmentVariables['LOCALAPPDATA'] = $sandbox
    $start.EnvironmentVariables['PATH'] = "$sandbox;$env:PATH"
    $code = '$PROFILE.CurrentUserAllHosts = $env:VIBEHUB_TEST_PROFILE; & $env:VIBEHUB_TEST_ADAPTER'
    $start.Arguments = '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -EncodedCommand ' + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($code))
    $process = [Diagnostics.Process]::Start($start)
    $process.StandardInput.WriteLine((ConvertTo-Json $request -Depth 20 -Compress))
    $process.StandardInput.Close()
    $output = $process.StandardOutput.ReadToEnd()
    $errors = $process.StandardError.ReadToEnd()
    $process.WaitForExit()
    $line = ($output -split '\r?\n' | Where-Object { $_.StartsWith('VIBEHUB_JSON:') } | Select-Object -Last 1)
    if (-not $line) { throw "Missing structured result: $errors" }
    $line.Substring(13) | ConvertFrom-Json
}
try {
    $hubAst = [System.Management.Automation.Language.Parser]::ParseFile($adapter, [ref]$null, [ref]$null)
    $hubFunction = $hubAst.Find({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Invoke-HubRtlLauncher'}, $true)
    . ([scriptblock]::Create($hubFunction.Extent.Text))
    $fakeLauncher = Join-Path $sandbox 'rtl-failure.ps1'
    [IO.File]::WriteAllText($fakeLauncher, 'param([switch]$Gui); if($Gui){throw "Unexpected native popup mode"}; Write-Host "Port 9226 is already used by another program."; exit 1')
    $launchError = $null
    try { Invoke-HubRtlLauncher $fakeLauncher } catch { $launchError = $_.Exception.Message }
    Assert ($launchError -eq 'VIBEHUB_LAUNCH_PORT_BUSY') 'Hub must convert launcher port conflicts into an inline error code without enabling GUI popups'
    [IO.File]::WriteAllText($fakeLauncher, 'Write-Host "Qoder is already running without the DevTools port."; exit 1')
    $launchError = $null
    try { Invoke-HubRtlLauncher $fakeLauncher } catch { $launchError = $_.Exception.Message }
    Assert ($launchError -eq 'VIBEHUB_LAUNCH_ALREADY_OPEN') 'Already-open launch errors must remain distinguishable from a port conflict'
    $shortcutTarget = $hubAst.Find({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Test-HubRtlShortcutTarget'}, $true)
    . ([scriptblock]::Create($shortcutTarget.Extent.Text))
    $oldLocalAppData = $env:LOCALAPPDATA
    try {
        $env:LOCALAPPDATA = $sandbox
        $installedTarget = Join-Path $sandbox 'VibeHub\apps\Qoder\launch.vbs'
        [IO.Directory]::CreateDirectory((Split-Path -Parent $installedTarget)) | Out-Null
        [IO.File]::WriteAllText($installedTarget, '')
        $adapterFolder = Join-Path $repo 'apps\Qoder'
        Assert (Test-HubRtlShortcutTarget $installedTarget $adapterFolder 'Qoder') 'The development app must recognize existing installed VibeHub shortcuts'
        Assert (-not (Test-HubRtlShortcutTarget $installedTarget $adapterFolder 'ZCode')) 'A shortcut for a different adapter must stay ineligible'
        Assert (-not (Test-HubRtlShortcutTarget $fakeLauncher $adapterFolder 'Qoder')) 'A shortcut pointing outside the managed adapter roots must stay ineligible'
    } finally { $env:LOCALAPPDATA = $oldLocalAppData }
    $proxyAst = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $repo 'apps\rtl-launch-lib.ps1'), [ref]$null, [ref]$null)
    $proxyFunction = $proxyAst.Find({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Resolve-RtlProxy'}, $true)
    . ([scriptblock]::Create($proxyFunction.Extent.Text))
    Assert ((Resolve-RtlProxy '' 'socks5h://127.0.0.1:10808') -eq 'socks5h://127.0.0.1:10808') 'RTL launchers must inherit the selected app proxy'
    Assert ((Resolve-RtlProxy 'http://127.0.0.1:8888' 'http://127.0.0.1:10808') -eq 'http://127.0.0.1:8888') 'Explicit proxy must take precedence'
    Assert ((Resolve-RtlProxy '' '') -eq '') 'No proxy must remain empty'
    $proxyError = $null
    try { Resolve-RtlProxy 'http://user:synthetic-secret@127.0.0.1:10808' '' } catch { $proxyError = $_.Exception.Message }
    Assert ($proxyError -and $proxyError -notmatch 'synthetic-secret') 'Embedded proxy credentials must fail without leaking their value'
    $developmentNode = Join-Path $repo 'apps\desktop\src-tauri\windows\payload\node.exe'
    if (Test-Path -LiteralPath $developmentNode -PathType Leaf) {
        . (Join-Path $repo 'apps\rtl-paths.ps1')
        $resolvedNode = Get-RtlNodePath (Join-Path $repo 'apps\Qoder')
        Assert ([IO.Path]::GetFullPath($resolvedNode) -eq [IO.Path]::GetFullPath($developmentNode)) 'RTL development launcher must select its prepared payload runtime'
        $shortcutInstaller = $hubAst.Find({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Install-HubRtlShortcut'}, $true)
        . ([scriptblock]::Create($shortcutInstaller.Extent.Text))
        $programs = Join-Path $sandbox 'Programs'
        $cursorShortcut = Install-HubRtlShortcut $repo 'cursor' $programs
        $expectedShortcut = Join-Path $programs 'VibeHub\Cursor RTL.lnk'
        Assert ($cursorShortcut.ok -and $cursorShortcut.shortcut -eq $expectedShortcut) 'Cursor RTL setup must create the VibeHub Start-menu shortcut'
        $expectedTarget = Join-Path $repo 'apps\Cursor\launch.vbs'
        Assert ([VibeHub.RtlShortcuts]::Target($expectedShortcut) -ieq $expectedTarget) 'Cursor RTL shortcut must target the bundled launcher'
        Assert ((Install-HubRtlShortcut $repo 'cursor' $programs).ok) 'Cursor RTL repair must be repeatable'
        $oldLocalAppData = $env:LOCALAPPDATA
        try {
            $env:LOCALAPPDATA = $sandbox
            $installedFolder = Split-Path -Parent $installedTarget
            $qoderShortcut = Join-Path $programs 'VibeHub\Qoder RTL.lnk'
            $installedIcon = Join-Path $installedFolder 'rtl-shortcut.ico'
            Copy-Item -LiteralPath (Join-Path $repo 'apps\Qoder\rtl-shortcut.ico') -Destination $installedIcon
            [VibeHub.RtlShortcuts]::Save($qoderShortcut, $installedTarget, $installedFolder, $installedIcon)
            Assert ((Install-HubRtlShortcut $repo 'qoder' $programs).ok -and [VibeHub.RtlShortcuts]::Target($qoderShortcut) -ieq $installedTarget) 'Explicit repair must preserve an owned installed launcher target'
        } finally { $env:LOCALAPPDATA = $oldLocalAppData }
    }
    [IO.File]::WriteAllText((Join-Path $sandbox 'oh-my-posh.cmd'), "@echo off`r`necho 99.0.0`r`n")
    $initial = "# original فارسی`r`n"
    [IO.File]::WriteAllText($profileFile, $initial, [Text.UTF8Encoding]::new($true))
    $detected = @(Run-Adapter @{operation='detect'})
    Assert ($detected.Count -eq 18) 'Detection must return the eighteen current app records (Pi CLI, Kiro and Cursor included)'
    Assert (@($detected | Where-Object { $_.installed -isnot [bool] }).Count -eq 0) 'Detection installed flags must be booleans'
    $editors = @(Run-Adapter @{operation='detect-editors'})
    Assert ($editors.Count -eq 0) 'General IDE discovery must stay retired'
    $knownEditorIds = @('vscode','vscode-insiders','antigravity','cursor','windsurf','zed','trae','kiro','vscodium')
    Assert (@($editors | Where-Object { $_.id -notin $knownEditorIds -or $_.installed -ne $true -or -not (Test-Path -LiteralPath $_.path -PathType Leaf) }).Count -eq 0) 'Editor scan must return only known apps with existing executable paths'
    Assert (@($editors.id | Select-Object -Unique).Count -eq $editors.Count) 'Editor scan must not return duplicate app records'
    $fakeEditorDir = Join-Path $sandbox 'Programs\Antigravity IDE'
    $fakeEditor = Join-Path $fakeEditorDir 'Antigravity IDE.exe'
    [IO.Directory]::CreateDirectory((Join-Path $fakeEditorDir 'resources\app')) | Out-Null
    [IO.File]::WriteAllText((Join-Path $fakeEditorDir 'resources\app\product.json'), '{"applicationName":"antigravity-ide","nameShort":"Antigravity IDE"}')
    $probeSource = Join-Path $sandbox 'proxy-probe.rs'
    $probeOutput = Join-Path $fakeEditorDir 'proxy-env.txt'
    $probeCode = 'use std::{env, fs}; fn main() { let args: Vec<String> = env::args().collect(); if let Ok(out) = env::var("VIBEHUB_PROJECT_PROBE") { fs::write(out, format!("{}\n{}", env::current_dir().unwrap().display(), args.get(1).unwrap_or(&String::new()))).unwrap(); } let proxy = env::var("HTTP_PROXY").unwrap_or_else(|_| "unset".to_string()); fs::write(r#"' + $probeOutput + '"#, proxy).unwrap(); }'
    [IO.File]::WriteAllText($probeSource, $probeCode, [Text.UTF8Encoding]::new($false))
    & rustc --edition=2021 $probeSource -o $fakeEditor
    if ($LASTEXITCODE -ne 0) { throw "Could not compile the temporary editor probe (rustc exit $LASTEXITCODE)" }
    $testEditor = @(Run-Adapter @{operation='detect'} | Where-Object { $_.id -eq 'antigravity-ide' -and $_.installed } | Select-Object -First 1)
    Assert ($testEditor.Count -eq 1 -and $testEditor[0].path -eq $fakeEditor) "The proxy launch test must resolve its sandbox editor; received: $($testEditor | ConvertTo-Json -Compress)"
    $fakeChatDir = Join-Path $sandbox 'Programs\ChatGPT'
    [IO.Directory]::CreateDirectory($fakeChatDir) | Out-Null
    Copy-Item -LiteralPath $fakeEditor -Destination (Join-Path $fakeChatDir 'ChatGPT.exe')
    Copy-Item -LiteralPath $fakeEditor -Destination (Join-Path $fakeChatDir 'Codex.exe')
    $chatApps = @(Run-Adapter @{operation='detect'} | Where-Object { $_.id -eq 'chatgpt' })
    Assert ($chatApps.Count -eq 1 -and $chatApps[0].installed) 'New and legacy desktop executables must produce a single installed ChatGPT/Codex record'
    $priorHttpProxy = $env:HTTP_PROXY
    try {
        $env:HTTP_PROXY = 'socks5h://127.0.0.1:10808'
        & $fakeEditor
        Assert ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $probeOutput)) 'The temporary editor probe must run before testing the adapter launch'
    } finally {
        $env:HTTP_PROXY = $priorHttpProxy
        Remove-Item -LiteralPath $probeOutput -Force -ErrorAction SilentlyContinue
    }
    $proxyLaunch = Run-Adapter @{operation='launch';req=@{appId='antigravity-ide';rtl=$false};proxyUrl='socks5h://127.0.0.1:10808';waitForTestExitMs=5000}
    Assert $proxyLaunch.proxyConfigured 'Proxy profile should be passed to the editor launch request'
    Assert (-not $proxyLaunch.proxyRoutingVerified) 'The adapter must not claim that IDE traffic was verified'
    Assert ($proxyLaunch.testProcessCompleted -and $proxyLaunch.testExitCode -eq 0) "The proxy child should exit cleanly; launch result=$($proxyLaunch | ConvertTo-Json -Compress)"
    Assert (Test-Path -LiteralPath $probeOutput) 'The proxy child must record its environment'
    Assert ([IO.File]::ReadAllText($probeOutput) -eq 'socks5h://127.0.0.1:10808') 'The selected proxy should reach the editor child process environment'
    $project = Join-Path $sandbox "پروژه فارسی ' & dollar $ with spaces"
    [IO.Directory]::CreateDirectory($project) | Out-Null
    $env:VIBEHUB_PROJECT_PROBE = Join-Path $sandbox 'project-result.txt'
    try {
        $projectLaunch = Run-Adapter @{operation='launch';req=@{appId='antigravity-ide';rtl=$false;cwd=$project};waitForTestExitMs=5000}
        Assert ($projectLaunch.ok -and $projectLaunch.testExitCode -eq 0) 'Project child must exit successfully'
        $received = [IO.File]::ReadAllLines($env:VIBEHUB_PROJECT_PROBE)
        Assert ($received[0] -eq $project) 'Project path must set the child working directory exactly'
        Assert ([IO.Path]::GetFullPath($received[1]) -eq $project) 'Project folder must reach the GUI as one argument, including Persian, spaces and metacharacters'
    } finally { Remove-Item Env:VIBEHUB_PROJECT_PROBE -ErrorAction SilentlyContinue }
    $batch = Run-Adapter @{operation='launch-states'; states=@{
        alive=@{pid=$PID;rtl=$false;since='fixture'}
        absent=$null
        failed=@{phase='failed';error='fixture error'}
    }}
    Assert ($batch.alive.phase -eq 'running') 'Batch status must check a live PID'
    Assert ($batch.absent.phase -eq 'idle') 'Batch status must preserve idle entries'
    Assert ($batch.failed.phase -eq 'failed' -and $batch.failed.error -eq 'fixture error') 'Batch status must preserve launch errors'
    [IO.File]::WriteAllText((Join-Path $sandbox 'mimocode.cmd'), "@echo off`r`n", [Text.UTF8Encoding]::new($false))
    $cli = @(Run-Adapter @{operation='detect'} | Where-Object { $_.id -eq 'mimocode' })
    Assert ($cli.Count -eq 1 -and $cli[0].installed -and $cli[0].path -eq (Join-Path $sandbox 'mimocode.cmd')) 'Fast PATH detection must find CMD shims'
    $state = Run-Adapter @{operation='terminal-detect'}
    Assert ($state.profilePath -eq $profileFile) "Test profile must be isolated. Received: $($state | ConvertTo-Json -Compress)"
    $applied = Run-Adapter @{operation='terminal-apply'}
    Assert $applied.ok 'Theme application failed'
    $once = [IO.File]::ReadAllText($profileFile)
    Assert ($once.Contains($initial)) 'Original profile text was lost'
    $null = Run-Adapter @{operation='terminal-apply'}
    Assert ([IO.File]::ReadAllText($profileFile) -eq $once) 'Theme application must be idempotent'
    Assert ([IO.File]::ReadAllText("$profileFile.vibehub.bak") -eq $initial) 'Backup must contain original text'
    [IO.File]::AppendAllText($profileFile, "# later user customization`r`n", [Text.UTF8Encoding]::new($true))
    $undone = Run-Adapter @{operation='terminal-undo'}
    Assert $undone.ok 'Undo failed'
    $after = [IO.File]::ReadAllText($profileFile)
    Assert ($after -eq ($initial + "# later user customization`r`n")) 'Undo must preserve subsequent user edits'
    $bad = Run-Adapter @{operation='font-install';which='untrusted'}
    Assert ([bool]$bad.error) 'Unknown font must fail before downloading'
    $bad = Run-Adapter @{operation='launch';req=@{appId='untrusted';rtl=$false}}
    Assert ([bool]$bad.error) 'Unknown app must fail before starting a process'
    $bad = Run-Adapter @{operation='stop-rtl';state=@{rtl=$true;injectorPid=$PID;injectorPath='not-the-owner.mjs'}}
    Assert ([bool]$bad.error) 'Stop must refuse an unrelated PID'
    Assert ([bool](Get-Process -Id $PID)) 'Unrelated process must remain alive'
    [IO.File]::WriteAllText($profileFile, '# >>> VibeHub managed prompt >>>', [Text.UTF8Encoding]::new($true))
    $bad = Run-Adapter @{operation='terminal-undo'}
    Assert ([bool]$bad.error) 'Malformed managed block must be preserved for inspection'
    "Native Windows behavioral suite: $passed assertions passed. Real user profile untouched."
} finally {
    # The only recursively removed directory was freshly created above under TEMP.
    $resolved = [IO.Path]::GetFullPath($sandbox)
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    if ($resolved.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase) -and (Split-Path -Leaf $resolved) -like 'vibehub-native-*') { Remove-Item -LiteralPath $resolved -Recurse -Force }
}
