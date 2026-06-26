# ADR-001: Tests adapter via fixtures et injection du baseDir

## Status

Accepted

## Context

L'adapter Claude lit des fichiers dans `~/.claude/` (session-meta, facets, transcripts JSONL). Pour tester la logique de parsing et de transformation sans dépendre de données réelles :

- On ne veut pas mocker le filesystem (complexité, dépendance supplémentaire)
- On veut un output déterministe, diffable, qui sert aussi de documentation du format attendu
- On veut pouvoir tester sur CI sans données personnelles

## Decision

1. **Injection explicite du `baseDir`** — les fonctions internes acceptent un paramètre optionnel `baseDir` (défaut : `~/.claude/`). L'API publique (`claudeAdapter`) reste inchangée.

2. **Fixtures sur disque** — un répertoire `packages/adapter-claude/fixtures/` reproduit la structure minimale de `~/.claude/` avec des données synthétiques et déterministes.

3. **Tests = snapshot du JSON de sortie** — on appelle `loadSessions()` avec le `baseDir` pointant sur les fixtures et on asserte le résultat contre un snapshot attendu.

## Consequences

- Changement minimal dans le code de production : propagation d'un paramètre `baseDir` dans `paths` → `sessions` → `transcript`
- Les fixtures documentent le contrat implicite entre Claude Code et notre adapter
- Ajouter un cas de test = ajouter un fichier dans fixtures
- Pas de dépendance à memfs ou autre mock fs

## Alternatives rejetées

- **Variable d'environnement (`CCM_CLAUDE_DIR`)** — Fonctionne mais invisible dans les signatures, plus dur à tracer
- **memfs / mock-fs** — Dépendance supplémentaire, fixtures en code moins lisibles que des vrais fichiers
- **Tests sur données réelles** — Non reproductible, non partageable, impossible sur CI
