# @ccm/cli

## Rôle

Package de distribution publié sur npm sous le nom `agentic-code-metrics`. Point d'entrée utilisateur via `npx agentic-code-metrics`.

## Structure

```
src/
├── cli.ts              # Couche mince cac : parse args → appelle commands
├── version-check.ts    # Notice non-bloquante « nouvelle version dispo » (registre npm, cache 24h)
├── commands/
│   ├── render.ts       # render(options) → lit la DB (@ccm/db) + YAML → renderHtml
│   ├── backfill.ts     # runBackfill(options) → @ccm/backfill (adapter → DB)
│   ├── setup.ts        # setup() + registerHook() → init DB + hooks Claude
│   ├── ingest.ts       # ingest(options) → hook SessionEnd : transcript → DB
│   └── event.ts        # recordEvent(options) → hook PostToolUse : événement → DB
```

L'accès SQLite passe toujours par `@ccm/db` (ADR-009). Aucune commande n'ouvre sql.js directement.

## ADRs

- [ADR-001](docs/adr/001-cac-separation.md) — cac pour le parsing, logique découplée → quand on modifie la structure CLI ou qu'on ajoute une sous-commande

## Principes

- `cli.ts` est le seul fichier qui importe cac
- Les commandes reçoivent des options typées, jamais argv brut
- Les commandes sont testables sans simuler un CLI

## Commandes

```bash
npx agentic-code-metrics setup        # Init DB + enregistre les hooks Claude
npx agentic-code-metrics backfill     # Rattrape l'historique ~/.claude → DB
npx agentic-code-metrics              # = render (DB → dashboard.html)
npx agentic-code-metrics render       # DB → dashboard.html
npx agentic-code-metrics ingest       # (hook SessionEnd) stdin → DB
npx agentic-code-metrics event <type> # (hook PostToolUse) stdin → DB
```

`CCM_DB_PATH` override le chemin de la base (tests e2e isolés, debug).
