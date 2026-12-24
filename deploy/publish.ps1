param(
  [Parameter(Mandatory = $true)]
  [string]$Server,

  [Parameter(Mandatory = $true)]
  [string]$User,

  [string]$AppPath = "/opt/aster-admin",
  [int]$SshPort = 22,
  [string]$IdentityFile = "",
  [string]$CommitMessage = "chore: deploy update"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Push-Location $root
try {
  $branch = (git branch --show-current).Trim()
  if (-not $branch) {
    throw "Cannot deploy from a detached HEAD."
  }

  git add -A
  git diff --cached --quiet
  if ($LASTEXITCODE -ne 0) {
    git commit -m $CommitMessage
    if ($LASTEXITCODE -ne 0) {
      throw "Git commit failed."
    }
  } else {
    Write-Host "No local changes to commit."
  }

  git push -u origin $branch
  if ($LASTEXITCODE -ne 0) {
    throw "Git push failed."
  }

  $sshArguments = @("-p", "$SshPort")
  if ($IdentityFile) {
    $sshArguments += @("-i", (Resolve-Path -LiteralPath $IdentityFile).Path)
  }

  $remoteScript = "/tmp/aster-admin-server-update.sh"
  $remoteCommand = "cd '$AppPath' && git fetch origin '$branch' && git show 'FETCH_HEAD:deploy/server-update.sh' > '$remoteScript' && sh '$remoteScript' '$branch'"
  $sshArguments += @("${User}@${Server}", $remoteCommand)

  & ssh @sshArguments
  if ($LASTEXITCODE -ne 0) {
    throw "Remote deployment failed."
  }

  Write-Host "Deployment completed for branch $branch."
} finally {
  Pop-Location
}
