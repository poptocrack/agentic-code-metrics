#!/usr/bin/env bash
#
# Smoke test end-to-end du pipeline complet, sur les VRAIES données ~/.claude.
#
# Lit les sessions réelles de l'utilisateur (~/.claude) mais écrit dans une base
# et un output TEMPORAIRES (via CCM_DB_PATH) — la base de production
# ~/.agentic-code-metrics/metrics.db n'est jamais touchée.
#
# Vérifie : backfill (FS → DB) puis render (DB → HTML) tournent sans erreur et
# produisent un dashboard exploitable. Réutiliser/étendre pour valider les
# futures features de bout en bout.
#
# Usage : pnpm e2e
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

WORK="$(mktemp -d -t ccm-e2e-XXXXXX)"
export CCM_DB_PATH="$WORK/metrics.db"
OUT_DIR="$WORK/output"
trap 'rm -rf "$WORK"' EXIT

CLAUDE_DIR="${HOME}/.claude"

echo "▶ e2e — données source : $CLAUDE_DIR"
echo "  base (isolée)       : $CCM_DB_PATH"
echo "  output (isolé)      : $OUT_DIR"
echo

if [ ! -d "$CLAUDE_DIR/usage-data/session-meta" ]; then
  echo "⚠ Aucune donnée Claude trouvée dans $CLAUDE_DIR — rien à backfiller."
  echo "  (Le test reste vert : le pipeline est exercé même à vide.)"
fi

fail() { echo "✗ ÉCHEC : $1" >&2; exit 1; }

# 1. Backfill : ~/.claude → DB temporaire
echo "▶ backfill"
BF_OUT="$(npx tsx packages/cli/src/cli.ts backfill 2>&1)"
echo "  $BF_OUT"
[ -f "$CCM_DB_PATH" ] || fail "la base n'a pas été créée par le backfill"
COUNT="$(printf '%s' "$BF_OUT" | grep -oE '[0-9]+ sessions' | grep -oE '[0-9]+' | head -1)"
COUNT="${COUNT:-0}"

# 3. Render : DB → HTML
echo "▶ render"
npx tsx packages/cli/src/cli.ts render -o "$OUT_DIR"
HTML="$OUT_DIR/dashboard.html"
[ -f "$HTML" ] || fail "dashboard.html non généré"

SIZE="$(wc -c < "$HTML" | tr -d ' ')"
[ "$SIZE" -gt 1000 ] || fail "dashboard.html trop petit ($SIZE octets) — render probablement cassé"
echo "  → dashboard.html généré ($SIZE octets)"

echo
echo "✓ e2e OK — backfill + render fonctionnent ($COUNT sessions, dashboard $SIZE octets)"
