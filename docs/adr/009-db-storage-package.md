# ADR-009: Couche de persistance `@ccm/db` avec mapping découplé

## Status

Accepted

## Context

Le code d'accès SQLite (ouverture, schéma, écriture, lecture) était dupliqué dans plusieurs commandes (`ingest`, `event`, `setup`, `load-sessions`). Avec la lecture directe de la base par le dashboard (ADR-007 révisé) et l'écriture par le backfill (ADR-010), le nombre de points d'accès à SQLite augmentait encore.

Deux besoins :

1. Un **point d'accès unique** à la base, pour éliminer la duplication et éviter que le schéma dérive d'une commande à l'autre.
2. Pouvoir faire évoluer le **format de stockage** indépendamment des **types métier** exposés (`SessionMetrics`), et inversement — sans couplage qui propage chaque changement de schéma dans tout le code.

## Decision

Créer le package **`@ccm/db`**, seule porte d'accès à SQLite.

- **Ne dépend que de `@ccm/core`** (les types du domaine). Aucune dépendance vers les adapters, le render ou le cli. Les dépendances pointent toujours « vers le bas » (vers core).
- **Définit ses propres types de persistance** (`SessionRow`, `EventRow`) qui reflètent les colonnes SQLite, distincts des types métier.
- **Expose des mappers** `sessionToRow` / `rowToSession` : c'est le **seul** endroit qui fait le pont domaine ↔ stockage. Le reste du code ne manipule jamais un `Row`, uniquement des `SessionMetrics`.
- **API** :
  - primitives bas niveau sur un handle : `openDb`, `initSchema`, `saveDb`, `upsertSession`, `querySessions`, `insertEvent`
  - API niveau chemin (ouvre / mute / persiste / ferme) : `initDb`, `writeSession`, `loadSessions`, `recordEvent`

## Consequences

- Plus de duplication sql.js — `ingest`, `event`, `setup`, `backfill` et `render` passent tous par `@ccm/db`.
- Le schéma de stockage peut évoluer sans toucher `SessionMetrics` (et inversement) : un seul fichier (`mappers.ts`) à ajuster.
- Le découpage par couche est explicite : core (types) → db (persistance) → cli/render/backfill (orchestration).
- `@ccm/db` reste réutilisable tel quel si un autre outil LLM est ajouté — il ne connaît que les types métier, stables.

## Alternatives rejetées

- **Garder la logique inline dupliquée** — duplication, et risque de dérive du schéma entre commandes.
- **Exposer `SessionMetrics` directement comme schéma (sans `Row`)** — couple le stockage au domaine ; toute évolution du schéma impacterait les types publics, et inversement.
