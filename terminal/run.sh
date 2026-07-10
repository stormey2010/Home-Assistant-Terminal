#!/usr/bin/env bash
set -euo pipefail

TERMINAL_THEME="auto"
TERMINAL_FONT_SIZE="15"

if [[ -f /data/options.json ]]; then
    TERMINAL_THEME="$(jq -r '.theme // "auto"' /data/options.json)"
    TERMINAL_FONT_SIZE="$(jq -r '.font_size // 15' /data/options.json)"
fi

export TERMINAL_THEME
export TERMINAL_FONT_SIZE

echo "[Terminal] Starting on Home Assistant ingress port 8099"
exec python3 /app/server.py
