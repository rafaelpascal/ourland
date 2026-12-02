param(
  [string]$EnvironmentFile = "backend/.env"
)

$ErrorActionPreference = "Stop"
$previousAppEnvironmentFile = $env:APP_ENV_FILE
Push-Location $PSScriptRoot
try {
  if (-not (Test-Path -LiteralPath $EnvironmentFile)) {
    throw "Missing $EnvironmentFile. Copy backend/.env.example to that path and configure the database password and initial admin credentials."
  }
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Install Docker Desktop (Windows) or Docker Engine with Compose (Linux)."
  }
  & docker info --format '{{.ServerVersion}}'
  if ($LASTEXITCODE -ne 0) { throw "Start Docker Desktop or the Docker Engine service, then retry." }
  # Compose's service env_file also uses this path so both services agree.
  $env:APP_ENV_FILE = $EnvironmentFile
  & docker compose --env-file $EnvironmentFile config --quiet
  if ($LASTEXITCODE -ne 0) { throw "Invalid Docker Compose configuration." }
  & docker compose --env-file $EnvironmentFile up --build --detach --wait --wait-timeout 180
  if ($LASTEXITCODE -ne 0) { throw "Deployment failed. Check docker compose logs app database." }
  Write-Host "Deployment ready. Default URL: http://localhost:8080 (or the configured HTTP_PORT). Admin: /admin"
} finally {
  if ($null -eq $previousAppEnvironmentFile) {
    Remove-Item Env:APP_ENV_FILE -ErrorAction SilentlyContinue
  } else {
    $env:APP_ENV_FILE = $previousAppEnvironmentFile
  }
  Pop-Location
}
