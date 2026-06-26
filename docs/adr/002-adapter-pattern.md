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

- Chaque adapter normalise vers `SessionMetrics[]` — format commun pour render et CLI
- Ajouter un outil = créer un nouveau package qui implémente l'interface
- Un adapter ne fait que de la lecture — jamais d'écriture dans les fichiers source
- Si un adapter ne trouve pas ses données, il retourne `[]` (pas d'erreur)
- Pour l'instant seul `@ccm/adapter-claude` existe

## Alternatives rejetées

- **Plugin dynamique (discovery at runtime)** — Over-engineered pour un outil perso, on sait quels adapters on a
- **Tout dans un seul fichier avec des if/else** — Ne scale pas, mélange les responsabilités
