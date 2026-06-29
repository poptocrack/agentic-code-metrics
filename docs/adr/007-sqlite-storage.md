# ADR-007: SQLite (sql.js) comme format de stockage persistant

## Status

Accepted

## Context

Le projet a un problème de rétention des données documenté dans `specs/data-retention.md` : Claude Code nettoie ses fichiers de session de manière imprévisible, causant la perte de la majorité des sessions historiques.

On a besoin d'un stockage persistant qui :

- Reçoit des données déjà transformées par l'adapter (format `SessionMetrics` propre et normalisé)
- Est requêtable facilement pour le dashboard (filtres, agrégations, comparaisons)
- Reste local-first, sans serveur, dans un fichier unique
- Fonctionne sans friction à l'installation via `npx`
- Supporte les évolutions futures (nouveaux filtres, nouvelles métriques) sans migration complexe

Le volume est faible : quelques sessions par jour, quelques centaines à terme.

## Decision

Utiliser **SQLite** via la bibliothèque **sql.js** (SQLite compilé en WebAssembly) comme stockage persistant des sessions.

Le flow d'ingestion est :

```
Source brute (~/.claude/) → Adapter (parse + transforme) → SQLite (données propres)
```

Le flow de lecture pour le dashboard :

```
SQLite → render (lit directement la base)
```

`render` lit les sessions **directement** dans SQLite (via `@ccm/db`, ADR-009) et génère le HTML — il n'y a pas d'étape `collect` ni de JSON intermédiaire (cela supersede le pipeline Unix d'ADR-004). Les expérimentations restent lues depuis `experiments.yaml` pour l'instant.

La base est alimentée de deux façons complémentaires :

- **Capture live** — le hook `SessionEnd` (ADR-008) écrit chaque session dès sa fin, via `parseTranscriptToSession` + `@ccm/db`.
- **Backfill** — la commande `backfill` (ADR-010) rattrape l'historique existant en lisant `Adapter.loadSessions()` et en écrivant en base.

Dans les deux cas, l'adapter transforme les données brutes en `SessionMetrics` ; l'écriture passe par `@ccm/db`, qui mappe `SessionMetrics` ↔ lignes SQLite (ADR-009). La base ne contient que des données normalisées, jamais du brut.

**sql.js** est choisi plutôt qu'un binding natif car :

- Zéro compilation à l'installation (WASM embarqué) — compatible avec la distribution `npx` (ADR-006)
- Fonctionne sur toutes les plateformes sans dépendance système (pas de node-gyp, pas de compilateur C)
- La performance est largement suffisante pour le volume de données

Le fichier SQLite est stocké dans `~/.agentic-code-metrics/metrics.db`.

## Consequences

- Le `render` devient un simple SELECT sur la base — plus de parsing des fichiers source à chaque exécution
- L'accès à SQLite est centralisé dans `@ccm/db` (ADR-009), avec mapping découplé entre types métier et lignes
- L'adapter conserve son rôle de transformation (ADR-002) mais intervient à l'ingestion plutôt qu'à la lecture
- Les évolutions futures (filtres complexes, agrégations, comparaisons avant/après) sont natives via SQL
- On parse une seule fois au moment de la capture, on ne re-parse jamais
- Si le format brut de Claude Code change, seul l'adapter bouge — la DB et le dashboard sont stables
- Le bundle npx est ~1MB plus lourd (fichier WASM de sql.js)
- L'API est asynchrone (pas de lecture synchrone comme better-sqlite3)

## Alternatives rejetées

- **Fichiers JSON/JSONL** — Simples et alignés avec le pipeline actuel, mais pas requêtables nativement. Les filtres et agrégations nécessiteraient de tout charger en mémoire et de re-implémenter une logique de query. Mauvaise base pour les évolutions futures.
- **better-sqlite3** — Plus rapide et API synchrone, mais nécessite une compilation native à l'installation. Incompatible avec le principe Zero friction pour une distribution via `npx` (risque de casse sur Windows sans build tools, CI sans compilateur, etc.).
- **PGLite** — PostgreSQL in-process, plus puissant, mais dépendance significativement plus lourde (~20MB+). Surdimensionné pour le volume et la complexité des requêtes du projet.
- **CSV** — Inspectable mais mal adapté aux données structurées avec champs imbriqués (friction types, tool calls). Pas requêtable sans tooling additionnel.
