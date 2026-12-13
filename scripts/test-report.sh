#!/usr/bin/env bash
# Regenerates docs/TEST_REPORT.md from real test runs. Usage: ./scripts/test-report.sh
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/TEST_REPORT.md"
export FORCE_COLOR=0 NO_COLOR=1
{
  echo "# Test Report"
  echo
  echo "Generated: $(date -u +'%Y-%m-%d %H:%M UTC')"
  echo
  echo "## Backend (Jest + Supertest, real SQLite file)"
  echo '```'
  (cd "$ROOT/backend" && npx jest --runInBand --coverage --verbose 2>&1)
  echo '```'
  echo
  echo "## Frontend (Vitest + Testing Library)"
  echo '```'
  (cd "$ROOT/frontend" && npx vitest run --reporter=verbose 2>&1)
  echo '```'
} > "$OUT"
echo "Wrote $OUT"
