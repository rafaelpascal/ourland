#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
environment_file="${1:-backend/.env}"

if [[ $# -gt 1 ]]; then
  printf 'Usage: bash deploy.sh [environment-file]\n' >&2
  exit 1
fi
if [[ ! -f "$environment_file" ]]; then
  printf 'Missing environment file: %s. Copy backend/.env.example and configure your credentials.\n' "$environment_file" >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1; then
  printf 'Install Docker Desktop or Docker Engine with Compose.\n' >&2
  exit 1
fi
if ! docker info --format '{{.ServerVersion}}'; then
  printf 'Start Docker Desktop or Docker Engine, then retry.\n' >&2
  exit 1
fi

# Native Windows Docker Compose needs a Windows path when Git Bash is used.
if command -v cygpath >/dev/null 2>&1; then
  environment_file="$(cygpath -m "$environment_file")"
fi
export APP_ENV_FILE="$environment_file"
docker compose --env-file "$environment_file" config --quiet
docker compose --env-file "$environment_file" up --build --detach --wait --wait-timeout 180
printf 'Deployment ready. Default URL: http://localhost:8080 (or the configured HTTP_PORT). Admin: /admin\n'
