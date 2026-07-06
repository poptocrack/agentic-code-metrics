# Adapters

## Concept

Un adapter est responsable de lire les données brutes d'un outil LLM spécifique et de les transformer en un format commun (`SessionMetrics`). Chaque outil a son propre format de stockage — l'adapter masque cette complexité.

## Interface commune

Chaque adapter expose :

- **loadSessions(filter?)** — Retourne la liste des sessions normalisées en `SessionMetrics`
- **name** — Identifiant de l'outil (ex: "claude", "codex", "mistral")

## Adapter Claude Code

### Les trois sources de données

Vérifié empiriquement (disque + doc officielle) le 2026-06-29. Claude Code expose trois sources de données locales sous `~/.claude/`, qui n'ont ni le même cycle de vie, ni le même niveau de garantie, ni le même niveau de documentation.

| Source | Chemin | Contenu | Quand est-elle produite ? | Documentée officiellement ? |
| ------ | ------ | ------- | ------------------------- | --------------------------- |
| Transcript | `projects/<projet-encodé>/<session-id>.jsonl` | Messages, tool calls, usage par turn, modèles utilisés | **Écrit en direct pendant la session**, garanti présent à la fin de session | **Oui** (seule source documentée) |
| session-meta | `usage-data/session-meta/<session-id>.json` | `project_path`, `start_time`, `duration_minutes`, `first_prompt`, `user_message_count` | **Uniquement après un run manuel de `/insights`** — PAS en fin de session | Non (404) |
| facets | `usage-data/facets/<session-id>.json` | `outcome`, `session_type`, `friction_counts` (analyse qualitative LLM) | **Uniquement après un run manuel de `/insights`** (analyse LLM coûteuse en temps/tokens) | Non (404) |

Ce que chaque source alimente :

- **Transcript** → tokens (input/output/cache), context peak, tool calls, top tools, tool errors, modèles utilisés → modèle principal, coût estimé, `firstPromptAt` / `prCreatedAt` → lead time PR.
- **session-meta** → `project_path`, `start_time`, `duration_minutes`, `first_prompt`, `user_message_count`.
- **facets** → `outcome` (évaluation qualitative de l'atteinte de l'objectif : `fully_achieved` / `mostly_achieved` / `partially_achieved` / `not_achieved` / `unclear_from_transcript`), `session_type`, `friction_counts`.

Priorité quand plusieurs sources existent : transcript > session-meta (le transcript est plus précis et plus fiable quand il existe).

### Identité du projet vs slug de chemin

Claude Code range chaque session sous `projects/<projet-encodé>/`, où `<projet-encodé>` est dérivé du **chemin absolu** du répertoire de travail. Ce slug ne définit PAS l'identité produit du projet (voir `specs/product-vision.md` → « Séparation par projet »).

Un même projet (dépôt git) peut correspondre à plusieurs slugs distincts : chaque git worktree, et chaque clone à un emplacement différent, produit son propre slug. Ces slugs doivent être ramenés vers l'identité produit unique du dépôt, de sorte qu'une session lancée depuis un worktree soit un **worktree rattaché** au projet du dépôt, et non un projet séparé.

Exigence de fiabilité : un faux regroupement (deux dépôts distincts fusionnés en un projet) est pire qu'un faux découpage (un worktree resté séparé). En cas de doute sur l'appartenance à un dépôt — notamment un répertoire qui n'est pas un dépôt git — l'identité retombe sur le chemin (comportement actuel).

### Les deux chemins de lecture

L'adapter Claude alimente la DB par deux chemins distincts, qui ne lisent PAS les mêmes sources et ne produisent donc PAS le même niveau de richesse.

| Chemin | Sources lues | Quand | Résultat |
| ------ | ------------ | ----- | -------- |
| Backfill (`loadSessions`) | session-meta + facets + transcript | Rattrapage d'historique, à la demande | Ligne **riche** (qualitatif inclus) |
| Hook live (`parseTranscriptToSession`) | transcript **uniquement** | Déclenché à la fin de chaque session | Ligne **maigre** |

Une ligne maigre a, par construction, ses champs qualitatifs vides ou neutres : `outcome=""`, `sessionType=""`, `firstPrompt=""`, `durationMinutes=0`, `frictionCounts={}`. Ces champs ne peuvent être renseignés qu'a posteriori, via un `/insights` puis un backfill.

### Difficultés connues (source de vérité)

Ces difficultés sont structurelles : elles découlent du fonctionnement de Claude Code, pas de notre implémentation. Elles contraignent ce que le produit peut promettre.

1. **Le qualitatif est impossible à capturer en live.** `outcome`, `session_type` et `friction_counts` n'existent qu'après un run `/insights` manuel et postérieur à la session. Aucun mécanisme de capture en fin de session ne peut les obtenir.
2. **Décalage temporel à la fin de session.** À la fin d'une session, seul le transcript existe. session-meta et facets n'apparaissent qu'après un `/insights` ultérieur (vérifié : sessions sans `/insights` = aucun meta/facets, dossier figé à l'heure du dernier `/insights`).
3. **Fenêtre de rétention de 30 jours sur les transcripts.** Le transcript est purgé au-delà de la rétention par défaut (`cleanupPeriodDays`, 30 jours). Au-delà, le backfill ne peut plus rien récupérer — la capture en fin de session est alors le seul filet de sécurité.
4. **Divergence entre les deux chemins.** Une même session peut avoir des valeurs différentes selon qu'elle vient du hook ou du backfill, parce que certains champs sont calculés depuis des sources différentes :

   | Champ | Source backfill | Source hook live |
   | ----- | --------------- | ---------------- |
   | userPrompts | `meta.user_message_count` | `transcript.userPrompts` (compté) |
   | date / startTime | `meta.start_time` | `transcript.firstPromptAt` |
   | toolCallsPerPrompt | calculé | `0` |

5. **Fragilité du format.** session-meta et facets ne sont pas documentés par Anthropic : leur format peut changer sans préavis. Seul le transcript est documenté officiellement.

### Conséquence produit

Aucune source seule ne donne des données à la fois complètes et durables. Pour un historique fiable il faut **combiner** :

- la capture en fin de session (immédiate, indépendante de la rétention 30 jours) pour ne perdre aucune session ;
- des runs `/insights` réguliers suivis d'un backfill pour enrichir les sessions avec le qualitatif (outcome, friction, type).

Le qualitatif reste donc dépendant d'une action manuelle de l'utilisateur (`/insights`) : le produit ne peut pas le garantir automatiquement.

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
- Si une session est détectée mais qu'il lui manque des sources (transcript, facets ou session-meta), l'adapter retourne les métriques disponibles avec un marqueur `partial: true`. Pas de crash, pas de session ignorée — on exploite ce qu'on a. Cas le plus fréquent : une session capturée en live (transcript seul) qui n'a jamais été passée par `/insights` reste partielle tant que le qualitatif n'a pas été enrichi.
- Le format de sortie est toujours `SessionMetrics[]` quel que soit l'adapter
