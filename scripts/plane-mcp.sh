#!/bin/sh
# Arranca el MCP oficial de Plane en stdio.
# Lee PLANE_PAT de .env.local y lo exporta como PLANE_API_KEY.
# PLANE_WORKSPACE_SLUG y PLANE_BASE_URL llegan por el entorno (.cursor/mcp.json).
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
env_file="$root/.env.local"

if [ ! -f "$env_file" ]; then
  echo "Falta .env.local con PLANE_PAT" >&2
  exit 1
fi

line=$(grep -E '^PLANE_PAT=' "$env_file" | tail -n 1 || true)
value=${line#*=}
value=$(printf '%s' "$value" | tr -d '\r')
case "$value" in
  \"*\") value=${value#\"}; value=${value%\"} ;;
  \'*\') value=${value#\'}; value=${value%\'} ;;
esac

if [ -z "$value" ]; then
  echo "PLANE_PAT tiene que estar en .env.local" >&2
  exit 1
fi

export PLANE_API_KEY="$value"

if command -v uvx >/dev/null 2>&1; then
  uvx_bin=$(command -v uvx)
elif [ -x "${HOME}/.local/bin/uvx" ]; then
  uvx_bin="${HOME}/.local/bin/uvx"
else
  echo "No se encontró uvx. Instala uv: https://docs.astral.sh/uv/" >&2
  exit 1
fi

exec "$uvx_bin" plane-mcp-server stdio
