# @ccm/db

## Rôle

Seule porte d'accès à SQLite (sql.js). Centralise ouverture, schéma, écriture et lecture. Voir [ADR-009](../../docs/adr/009-db-storage-package.md).

## Contrainte clé

- **Ne dépend QUE de `@ccm/core`** (les types métier). Jamais d'adapter, de render ou de cli.
- Définit ses **propres types de persistance** (`SessionRow`, `EventRow`) — distincts des types métier.
- Les **mappers** (`mappers.ts`) sont le seul pont domaine ↔ stockage. Le reste du code ne manipule jamais un `Row`. On peut faire évoluer le schéma sans toucher `SessionMetrics`, et inversement.

## Structure

```
src/
├── schema.ts       # SCHEMA SQL + SESSION_COLUMNS (ordre des colonnes)
├── types.ts        # SessionRow, EventRow, SessionEvent (forme de persistance)
├── mappers.ts      # sessionToRow / rowToSession (domaine ↔ stockage)
├── db.ts           # Primitives (openDb, initSchema, saveDb, upsert/query/insert)
│                   # + API niveau chemin (initDb, writeSession, loadSessions, recordEvent)
└── index.ts        # Barrel export
```

## Règle

Tout nouvel accès à la base passe par ce package. Si une colonne change, ajuster **schema.ts + types.ts + mappers.ts** ensemble (et eux seuls).

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
```
