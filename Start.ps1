$ErrorActionPreference = 'Stop'
$taskRoot = $PSScriptRoot
$taskNode = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $taskNode) {
  $taskBundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
  if (Test-Path -LiteralPath $taskBundledNode) { $taskNode = $taskBundledNode }
  else { throw 'Node.js 24 or newer is required. Install it, then run this launcher again.' }
}
if (-not $env:FH_DATA_DIR) { $env:FH_DATA_DIR = Join-Path $taskRoot '.private' }
New-Item -ItemType Directory -Force -Path $env:FH_DATA_DIR | Out-Null
$taskProcess = Start-Process -FilePath $taskNode -ArgumentList 'server.mjs' -WorkingDirectory $taskRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $env:FH_DATA_DIR 'server.log') -RedirectStandardError (Join-Path $env:FH_DATA_DIR 'server-error.log')
$taskProcess.Id | Set-Content -LiteralPath (Join-Path $env:FH_DATA_DIR 'server.pid')
$taskPort = if ($env:PORT) { $env:PORT } else { '4317' }
Write-Host "App starting at http://127.0.0.1:$taskPort"
Write-Host "Owner key: $(Join-Path $env:FH_DATA_DIR 'owner-key.txt')"
Write-Host "To stop this server: Stop-Process -Id $($taskProcess.Id)"
