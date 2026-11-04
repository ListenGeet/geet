#!/usr/bin/env bash
# npm run test:sql — needs a local PostgreSQL 14+ reachable via standard PG* env vars (PGHOST, PGUSER...).
# Uses a throwaway database; never touches Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=geet_test_$$
psql -d postgres -qc "create database $DB"
trap 'psql -d postgres -qc "drop database if exists $DB" >/dev/null' EXIT
P="psql -d $DB -q -v ON_ERROR_STOP=1"
$P -f tests/sql-stubs.sql
for f in supabase/migrations/00[12345]*.sql; do $P -f "$f" >/dev/null; done
for f in supabase/migrations/00[345]*.sql; do $P -f "$f" >/dev/null; done   # re-runnability
if OUT=$(cat tests/recommendations.test.sql tests/scale.test.sql tests/friend_messages.test.sql | $P -f - 2>&1); then
  echo "$OUT" | grep -c "ok - " | xargs echo "assertions passed:"; echo "SQL tests passed"
else
  echo "$OUT" | grep -E "ok - |FAIL|ERROR"; echo "SQL tests FAILED"; exit 1
fi
