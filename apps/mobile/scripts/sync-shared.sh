#!/usr/bin/env bash
# Copies the pure-TS files the app needs from packages/shared (this app lives in apps/mobile).
# Usage: npm run sync:shared   (override the source with GEET_SHARED_SRC=/path/to/packages/shared/src)
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${GEET_SHARED_SRC:-$HERE/../../packages/shared/src}"
for f in profile.ts social.ts; do cp "$SRC/$f" "$HERE/src/shared/$f"; done
echo "synced profile.ts social.ts from $SRC"
