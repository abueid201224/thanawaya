#!/usr/bin/env bash
# Applies migrations 001..N to a throwaway database and runs the RLS/sync assertions.
# Usage: PGHOST=localhost PGPORT=5432 PGUSER=postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="thanaweya_migration_test"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
trap 'psql -q -d postgres -c "DROP DATABASE IF EXISTS $DB" >/dev/null 2>&1 || true' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$1" >/dev/null; }
run tests/harness.sql
for f in migrations/*.sql; do echo "apply $f"; run "$f"; done
echo "re-apply (must be idempotent)"; for f in migrations/*.sql; do run "$f"; done
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f tests/rls.test.sql
