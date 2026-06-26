# Adapters

## Concept

Un adapter est responsable de lire les données brutes d'un outil LLM spécifique et de les transformer en un format commun (`SessionMetrics`). Chaque outil a son propre format de stockage — l'adapter masque cette complexité.

## Interface commune

Chaque adapter expose :

- **loadSessions(filter?)** — Retourne la liste des sessions normalisées en `SessionMetrics`
- **name** — Identifiant de l'outil (ex: "claude", "codex", "mistral")

## Adapter Claude Code

Source des données (fichiers locaux dans `~/.claude/`) :

| Source                           | Contenu                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| `usage-data/session-meta/*.json` | Métadonnées de session (durée, prompts, tokens, timestamps) |
| `usage-data/facets/*.json`       | Analyse qualitative (outcome, friction, satisfaction)       |
| `projects/*/<session-id>.jsonl`  | Transcript complet (messages, tool calls, usage par turn)   |

Priorité : transcript > session-meta (le transcript est plus précis quand il existe).

### Signaux détectés dans le transcript

En plus des métriques de base (tokens, usage), l'adapter extrait des signaux spécifiques du transcript :

| Signal | Pattern détecté | Métrique alimentée |
| ------ | --------------- | ------------------ |
| PR création (CLI) | Tool call Bash contenant `gh pr create` | Lead time (Prompt → PR) |
| PR création (MCP) | Tool call MCP `mcp__github__create_pull_request` (ou variante) | Lead time (Prompt → PR) |

## Rétention des données source

Claude Code ne garantit pas la persistance de ses fichiers de session. Ce probleme, son impact et les contraintes de resolution sont documentes dans [`specs/data-retention.md`](data-retention.md).

L'adapter reste en lecture seule. La solution de retention est un mecanisme externe a l'adapter qui persiste les donnees avant qu'elles ne soient nettoyees par Claude Code. L'adapter peut ensuite lire depuis plusieurs sources (live + archive) pour reconstituer un historique complet.

## Adapters futurs (hors scope initial)

| Outil          | Source probable                                         | Notes                                   |
| -------------- | ------------------------------------------------------- | --------------------------------------- |
| Codex (OpenAI) | À investiguer — probablement `~/.codex/` ou logs locaux | Format inconnu pour l'instant           |
| Mistral        | À investiguer                                           | Pas de CLI connue avec historique local |
| Cursor         | `~/.cursor/`                                            | Stockage SQLite probable                |

## Règles

- Un adapter ne fait que de la lecture — jamais d'écriture dans les fichiers source
- Si le répertoire source n'existe pas (outil jamais utilisé), l'adapter retourne une liste vide
- Si une session est détectée (session-meta présent) mais qu'il manque le transcript ou les facets, l'adapter retourne les métriques disponibles avec un marqueur `partial: true`. Pas de crash, pas de session ignorée — on exploite ce qu'on a.
- Le format de sortie est toujours `SessionMetrics[]` quel que soit l'adapter
