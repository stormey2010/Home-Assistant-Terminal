#!/usr/bin/with-contenv bashio
set -e

export TERMINAL_THEME="$(bashio::config 'theme')"
export TERMINAL_FONT_SIZE="$(bashio::config 'font_size')"

bashio::log.info "Starting Better Terminal on Home Assistant ingress port 8099"
exec python3 /app/server.py

