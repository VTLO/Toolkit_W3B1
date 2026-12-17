#!/bin/sh
# VTLO Toolkit W3B1 — local server (full bridge: TLS, ports, WHOIS, raw DNS, traceroute)
# Usage: ./start.sh [--port 8787] [--lan] [--open]
cd "$(dirname "$0")" && exec node server/server.js "$@"
