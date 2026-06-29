# ADR-010: Backfill générique — rattrapage de l'historique paramétré par adapter

## Status

Accepted

## Context

La base est alimentée par la **capture live** : le hook `SessionEnd` (ADR-008) écrit chaque session dès qu'elle se termine. Mais ce mécanisme ne voit que les sessions **futures**.

Il restait l'**ancien scan filesystem** de l'adapter Claude (`loadSessions()` lisant `~/.claude/usage-data/`), qui voyait tout l'historique mais se contentait de cracher du JSON sur stdout sans rien persister. On voulait réutiliser ce scan pour **rattraper l'historique existant** dans la base.

Question soulevée : ce rattrapage est-il **spécifique à Claude** (les facets, session-meta sont propres à Claude Code), ou **générique** ?

## Decision

Une commande **`backfill` générique**, paramétrée par source/adapter.

- L'**orchestration** (« lire toutes les sessions d'une source → les écrire en base ») ne connaît **aucun format d'outil**. Elle vit dans le package `@ccm/backfill`.
- Le **décodage spécifique** (facets, session-meta, transcripts Claude) reste dans l'adapter, via `Adapter.loadSessions()` (ADR-002). Rien de spécifique Claude ne sort de `@ccm/adapter-claude`.
- Un **registre de sources** (`resolveSource`) relie un nom à un adapter : `backfill --source claude` aujourd'hui ; `--source codex` demain réutilisera la même mécanique avec un futur `@ccm/adapter-codex`.
- `@ccm/backfill` utilise un adapter (lecture) + `@ccm/db.writeSession` (écriture).

```
backfill --source claude
   ├─ resolveSource("claude") → adapter Claude
   ├─ adapter.loadSessions()       ← décodage spécifique Claude (ADR-002)
   └─ @ccm/db.writeSession(...)    ← écriture générique (ADR-009)
```

## Consequences

- **Capture live** (hook, ADR-008) et **backfill** (historique) se superposent proprement à l'adapter pattern. L'adapter est un **reader pur à deux modes** :
  - `loadSessions(filter)` — lecture en masse de l'historique (backfill)
  - `parseTranscriptToSession(path, cwd)` — lecture d'une session (hook live)
- Ajouter un outil = écrire son adapter + l'enregistrer dans le registre de sources. Le backfill ne bouge pas.
- L'ancien point d'entrée `adapter-claude/src/index.ts` (collect JSON sur stdout) est supprimé — remplacé par le backfill qui écrit en base.

## Alternatives rejetées

- **Backfill spécifique Claude** — dupliquerait la responsabilité de l'adapter et ne passerait pas à l'échelle des autres outils. Le décodage appartient à l'adapter (ADR-002), pas au backfill.
