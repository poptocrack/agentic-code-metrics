# ADR-002: Adapter pattern

## Status

Accepted

## Context

Chaque outil LLM (Claude Code, Codex, Cursor, Mistral) stocke ses données de session dans un format différent. On doit pouvoir ajouter le support d'un nouvel outil sans modifier le code existant.

## Decision

Interface `Adapter` définie dans `@ccm/core`, un package par outil dans `packages/adapter-<name>/`.

```typescript
interface Adapter {
  name: string;
  loadSessions(filter?: { project?: string }): SessionMetrics[];
}
```

## Consequences

- Chaque adapter normalise vers `SessionMetrics` — format commun consommé en aval
- Ajouter un outil = créer un nouveau package qui implémente l'interface
- Un adapter ne fait que de la **lecture** — jamais d'écriture (ni dans les fichiers source, ni dans la base). L'écriture en base est la responsabilité de `@ccm/db` (ADR-009), invoquée par les consommateurs (backfill, hook ingest).
- L'adapter est un **reader pur à deux modes** :
  - `loadSessions(filter)` — lecture en masse de l'historique, consommée par le backfill générique (ADR-010)
  - `parseTranscriptToSession(path, cwd)` — lecture d'une session, consommée par la capture live (hook `SessionEnd`, ADR-008)
- Si un adapter ne trouve pas ses données, il retourne `[]` (pas d'erreur)
- Pour l'instant seul `@ccm/adapter-claude` existe ; le registre de sources (ADR-010) en référence la liste

## Alternatives rejetées

- **Plugin dynamique (discovery at runtime)** — Over-engineered pour un outil perso, on sait quels adapters on a
- **Tout dans un seul fichier avec des if/else** — Ne scale pas, mélange les responsabilités
