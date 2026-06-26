# @ccm/adapter-claude

## Rôle

Lit les données brutes de Claude Code (`~/.claude/`) et les transforme en `SessionMetrics[]`.

## Structure

```
src/
├── adapter.ts      # Point d'entrée public (implémente l'interface Adapter)
├── sessions.ts     # Orchestre la lecture : session-meta + facets + transcript
├── transcript.ts   # Parse un fichier .jsonl de transcript
├── paths.ts        # Résolution des chemins (baseDir injectable pour les tests)
└── index.ts        # CLI collect (stdout JSON)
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
pnpm collect           # Depuis la racine : exécute l'adapter et sort du JSON
```
