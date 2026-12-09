#!/usr/bin/env bash
# Usage: GEET_WEB_REPO=../geet npm run sync:shared
set -euo pipefail
SRC="${GEET_WEB_REPO:?set GEET_WEB_REPO to the web repo path}/packages/shared/src"
for f in profile.ts social.ts; do cp "$SRC/$f" "$(dirname "$0")/../src/shared/$f"; done
echo "synced profile.ts social.ts"
