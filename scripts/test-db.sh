#!/usr/bin/env bash
# Prüft die Migrationen gegen ein lokales PostgreSQL mit nachgebauten Supabase-Rollen.
# Aufruf: npm run test:db   (braucht initdb/pg_ctl/psql von PostgreSQL 15+)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
export PATH="$BIN:$PATH"
DATA="$(mktemp -d)"; PORT=54329
if [ "$(id -u)" = "0" ]; then RUN="runuser -u postgres --"; chown -R postgres "$DATA"; else RUN=""; fi
cleanup() { $RUN pg_ctl -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
$RUN initdb -D "$DATA" -U postgres --auth=trust >/dev/null
$RUN pg_ctl -D "$DATA" -o "-p $PORT -k /tmp" -l "$DATA/log" start >/dev/null
sleep 1
PSQL=(psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c "create database t"
"${PSQL[@]}" -d t -f "$ROOT/supabase/tests/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -d t -f "$f"; done
"${PSQL[@]}" -d t -f "$ROOT/supabase/tests/rls_test.sql"
echo "Datenbank-Tests bestanden."
