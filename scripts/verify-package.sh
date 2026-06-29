#!/usr/bin/env bash
#
# Vérifie que le package publié sur npm fonctionnera réellement.
#
# Reproduit fidèlement l'expérience d'un utilisateur final : build → npm pack →
# installation du tarball dans un dossier VIERGE hors du monorepo (donc sans
# accès aux node_modules du workspace) → exécution réelle du binaire installé.
#
# C'est le test qui prouve que :
#   - le bundle pkgroll embarque bien tous les packages @ccm/* (privés),
#   - les dépendances externes (cac, sql.js) s'installent correctement,
#   - le .wasm de sql.js se charge depuis le package installé (le point
#     historiquement douteux).
#
# Si ce script passe au vert, le package est publiable.
#
# Usage : pnpm verify-package
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLI_DIR="$ROOT/packages/cli"

WORK="$(mktemp -d -t ccm-verify-XXXXXX)"
trap 'rm -rf "$WORK"' EXIT

fail() { echo "✗ ÉCHEC : $1" >&2; exit 1; }

echo "▶ build (pkgroll)"
pnpm --filter agentic-code-metrics build >/dev/null

# 1. Package le tarball exactement comme npm publish l'enverrait
echo "▶ npm pack"
TARBALL="$(cd "$CLI_DIR" && npm pack --pack-destination "$WORK" --silent)"
TARBALL="$WORK/$TARBALL"
[ -f "$TARBALL" ] || fail "tarball non produit par npm pack"
echo "  → $(basename "$TARBALL")"

# 2. Installe le tarball dans un projet vierge, isolé du monorepo
INSTALL_DIR="$WORK/consumer"
mkdir -p "$INSTALL_DIR"
echo "▶ installation à blanc dans $INSTALL_DIR"
(
  cd "$INSTALL_DIR"
  npm init -y >/dev/null 2>&1
  # --no-workspaces / --install-links : traite le tarball comme un vrai paquet
  # publié, sans remonter au workspace pnpm parent.
  npm install "$TARBALL" --no-fund --no-audit --silent
)

BIN="$INSTALL_DIR/node_modules/.bin/agentic-code-metrics"
[ -x "$BIN" ] || fail "binaire agentic-code-metrics non installé/exécutable"

# 3. Exécute le binaire installé sur une base ISOLÉE.
#    render ouvre la base via sql.js → force le chargement du .wasm depuis
#    le package installé. C'est l'assertion clé sur le bundle.
export CCM_DB_PATH="$WORK/metrics.db"
OUT_DIR="$WORK/output"

echo "▶ --version"
VERSION="$("$BIN" --version)"
echo "  → $VERSION"

echo "▶ render (charge sql.js + wasm, génère le HTML)"
"$BIN" render -o "$OUT_DIR" || fail "le binaire installé a planté sur 'render' (bundle/wasm cassé ?)"

HTML="$OUT_DIR/dashboard.html"
[ -f "$HTML" ] || fail "dashboard.html non généré par le binaire installé"
SIZE="$(wc -c < "$HTML" | tr -d ' ')"
[ "$SIZE" -gt 1000 ] || fail "dashboard.html trop petit ($SIZE octets)"

echo
echo "✓ verify-package OK — le tarball s'installe et tourne hors du monorepo"
echo "  version : $VERSION"
echo "  bundle  : sql.js + wasm chargés, dashboard généré ($SIZE octets)"
