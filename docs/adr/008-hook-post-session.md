# ADR-008: Hooks Claude Code comme mécanisme de capture

## Status

Accepted

## Context

La spec `data-retention.md` exige que 100% des sessions futures soient persistées après le setup, avec zéro maintenance. Le stockage SQLite est décidé (ADR-007), mais il reste à déterminer **quand et comment** déclencher l'ingestion des données brutes vers la base.

Le risque principal : Claude Code peut nettoyer ses fichiers de session à tout moment. Le mécanisme de capture doit intervenir **avant** que les données disparaissent, idéalement dès que la session se termine.

Contraintes issues de la spec :

- Setup en une commande maximum
- Zéro maintenance après (pas de process à surveiller, pas de relance manuelle)
- Pas de modification des fichiers source Claude Code (lecture seule)

## Decision

Utiliser les **hooks natifs de Claude Code** enregistrés dans la configuration utilisateur (`~/.claude/settings.json`) pour capturer les données à deux moments :

### 1. SessionEnd — Ingestion du transcript

À la fin de chaque session, un hook `SessionEnd` déclenche l'ingestion complète :

```
Session Claude Code se termine
  → Hook reçoit session_id + transcript_path en stdin (JSON)
    → Adapter lit le transcript de la session
      → Écrit les SessionMetrics dans SQLite (ADR-007)
```

Le transcript est la source de vérité (plus riche que session-meta). Son chemin est garanti dans l'input du hook.

### 2. PostToolUse — Capture d'événements en temps réel

Des hooks `PostToolUse` capturent des événements datés pendant la session, pour fiabiliser les métriques qui dépendent d'un timestamp précis :

```
Claude exécute `gh pr create` ou `git push`
  → Hook reçoit session_id + tool_input + tool_output en stdin (JSON)
    → Enregistre l'événement horodaté dans SQLite (session_id, type, timestamp)
```

Événements capturés (v1) :
- **pr-created** — Matcher `Bash`, filtre `if: "Bash(gh pr create*)"`. Fiabilise le lead time Prompt → PR.

Événements futurs identifiés (hors scope v1) :
- **git-push** — Pour mesurer les itérations post-PR (retravail après review/CI). Nécessite de relier plusieurs sessions à une même branche/PR — complexité à traiter plus tard.

Ces hooks utilisent le champ `if` (permission rule syntax) pour ne se déclencher que sur les commandes pertinentes.

### Setup

La commande `npx agentic-code-metrics setup` enregistre tous les hooks automatiquement dans les settings utilisateur. C'est le one-liner du setup initial.

Les hooks sont un mécanisme natif de Claude Code (exécution de commandes shell en réponse à des événements). Ils ne nécessitent aucun process persistant, aucun daemon, aucune tâche planifiée.

## Consequences

- Capture immédiate : les données sont persistées dès la fin de la session, avant tout nettoyage potentiel
- Événements horodatés avec précision : plus besoin de déduire les timestamps du transcript
- Zéro process en arrière-plan — les hooks sont invoqués par Claude Code lui-même
- Garantie de complétude : chaque session déclenche une ingestion, pas de fenêtre de perte
- La commande `setup` doit être capable d'écrire dans la configuration Claude Code (settings utilisateur)
- Le schéma SQLite (ADR-007) doit prévoir une table `events` en plus de `sessions`
- Si Claude Code évolue et change son système de hooks, l'intégration doit être mise à jour
- Si l'utilisateur utilise un autre outil LLM (futur adapter Codex/Cursor), chaque outil aura besoin de son propre mécanisme de déclenchement — les hooks sont spécifiques à Claude Code

## Alternatives rejetées

- **Cron périodique** — Fenêtre de risque entre deux exécutions : si Claude Code nettoie les fichiers entre deux runs, la donnée est perdue. Incompatible avec la garantie de 100% de complétude. De plus, nécessite un système de scheduling (crontab, launchd) qui varie selon l'OS et qui peut être désactivé par l'utilisateur.
- **Watcher filesystem (fs.watch)** — Nécessite un daemon persistant en arrière-plan. Contraire à la contrainte "zéro maintenance" : le process peut crasher, être tué au reboot, consommer des ressources en continu. L'utilisateur devrait vérifier qu'il tourne.
- **Capture au moment du collect** — Le comportement actuel : on parse les fichiers source à la demande. Ne résout pas le problème de rétention puisque les fichiers peuvent avoir disparu avant que l'utilisateur lance `collect`.
