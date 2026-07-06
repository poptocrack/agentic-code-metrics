# @ccm/adapter-claude

## Rôle

**Reader pur** : lit les données brutes de Claude Code (`~/.claude/`) et les transforme en `SessionMetrics`. N'écrit jamais (ni source, ni base) — l'écriture est la responsabilité de `@ccm/db` (ADR-009).

Deux modes de lecture (ADR-002) :
- `loadSessions(filter)` — scan en masse de l'historique, consommé par le **backfill** (`@ccm/backfill`, ADR-010)
- `parseTranscriptToSession(path, cwd)` — une session, consommé par la **capture live** (hook `SessionEnd` → `ingest`, ADR-008)

## Structure

```
src/
├── adapter.ts      # Point d'entrée public (Adapter + parseTranscriptToSession)
├── sessions.ts     # Scan en masse : session-meta + facets + transcript
├── transcript.ts   # Parse un fichier .jsonl de transcript
├── project.ts      # Identité projet : chemin de travail → dépôt git (worktrees rattachés)
└── paths.ts        # Résolution des chemins (baseDir injectable pour les tests)
```

## Stratégie de test (docs/adr/001-testing-fixtures.md)

Les tests utilisent des **fixtures sur disque** + **injection du `baseDir`** :

```
fixtures/
├── usage-data/session-meta/   # Fichiers JSON session-meta synthétiques
├── usage-data/facets/         # Fichiers JSON facets synthétiques
└── projects/<project>/        # Fichiers .jsonl transcript synthétiques
```

Pour tester :
1. Créer des fichiers fixtures qui reproduisent le format Claude Code
2. Appeler `loadSessions({ baseDir: "fixtures/" })` 
3. Asserter le `SessionMetrics[]` retourné

### Règles fixtures

- Timestamps et IDs fixés (pas de Date.now(), pas d'UUID aléatoire)
- Données minimales : juste assez de champs pour couvrir le chemin testé
- Un scénario par "cas" : session complète, session sans transcript, session sans facets, etc.

## Sources de données Claude Code

| Fichier | Format | Contenu clé |
|---------|--------|-------------|
| `usage-data/session-meta/*.json` | JSON | session_id, project_path, start_time, duration_minutes, tokens, user_message_count |
| `usage-data/facets/*.json` | JSON | outcome, friction_counts, session_type |
| `projects/<hash>/<session-id>.jsonl` | JSONL | Messages user/assistant avec usage, tool_use blocks, timestamps |

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
# Pas de CLI ici : la lecture est consommée par @ccm/backfill (pnpm backfill) et le hook ingest
```
